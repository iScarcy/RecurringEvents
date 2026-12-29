using System.Runtime.InteropServices;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using OpenTelemetry.Logs;
using OpenTelemetry.Resources;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;
using RecurringEvents.Worker.Configurations;
using RecurringEvents.Infrastructure;
using RecurringEvents.Infrastructure.DomainEvents;
using RecurringEvents.Worker.Models;
using RecurringEvents.Worker.Service;
using System.Text;
using System.Text.Json;

var builder = new ConfigurationBuilder();

    builder.SetBasePath(Directory.GetCurrentDirectory())
    .AddJsonFile("appsettings.json", optional: false, reloadOnChange: true)
    .AddEnvironmentVariables();

    IConfiguration config = builder.Build();
   

    var optsRabbitSettings = new RabbitSettings();
    var configRabbitSettings = config.GetSection("RabbitSettings");
    configRabbitSettings.Bind(optsRabbitSettings);

    
    var connectionString = config.GetConnectionString("DefaultConnection")
        ?? throw new InvalidOperationException(
            "Connection string 'DefaultConnection' is not configured.");
    
    var services = new ServiceCollection();
    services.AddInfrastructure(connectionString);
    services.AddMediatR(cfg =>
        cfg.RegisterServicesFromAssembly(typeof(EventWasCreatedHandler).Assembly));
    services.AddScoped<EventService>();
    services.AddLogging(logging =>
    {
        logging.AddConsole();
        logging.AddOpenTelemetry(options =>
        {
            var serviceName = Environment.GetEnvironmentVariable("OTEL_SERVICE_NAME")
                ?? "recurring-events-worker";
            options.SetResourceBuilder(
                ResourceBuilder.CreateDefault().AddService(serviceName: serviceName));
            options.IncludeFormattedMessage = true;
            options.IncludeScopes = true;
            options.ParseStateValues = true;
            options.AddOtlpExporter();
        });
    });
    using var serviceProvider = services.BuildServiceProvider();
    var logger = serviceProvider
        .GetRequiredService<ILoggerFactory>()
        .CreateLogger("RecurringEvents.Worker");
 
    logger.LogInformation(
        "Connecting to RabbitMQ at {RabbitMqHost}:{RabbitMqPort}.",
        optsRabbitSettings.HostName,
        optsRabbitSettings.Port);
    var factory = new ConnectionFactory() { HostName = optsRabbitSettings.HostName, Port = optsRabbitSettings.Port, UserName = optsRabbitSettings.UserName, Password = optsRabbitSettings.Password, VirtualHost = "/" };
          
using var connection = await factory.CreateConnectionAsync();
using var channel = await connection.CreateChannelAsync();
    
await channel.QueueDeclareAsync(queue: optsRabbitSettings.EventQueue, durable: true, exclusive: false,
    autoDelete: false, arguments: new Dictionary<string, object?> { { "x-queue-type", "classic" } });

await channel.BasicQosAsync(prefetchSize: 0, prefetchCount: 1, global: false);

logger.LogInformation(
    "Waiting for messages from {MessagingDestinationName}.",
    optsRabbitSettings.EventQueue);

var jsonOptions = new JsonSerializerOptions
{
    PropertyNameCaseInsensitive = true
};

var consumer = new AsyncEventingBasicConsumer(channel);
consumer.ReceivedAsync += async (model, ea) =>
{
    Guid? messageId = null;
    try
    {
        byte[] body = ea.Body.ToArray();
        var message = Encoding.UTF8.GetString(body);
        var msg = JsonSerializer.Deserialize<Message>(message, jsonOptions)
            ?? throw new JsonException("The message payload is empty or invalid.");
       

        logger.LogInformation(
            "Received event message  {MessagingDestinationName} with routing key {RoutingKey}.",
            
            optsRabbitSettings.EventQueue,
            ea.RoutingKey);

        using var scope = serviceProvider.CreateScope();
        var eventService = scope.ServiceProvider.GetRequiredService<EventService>();
        await eventService.ProcessEventAsync(msg, ea.RoutingKey);

        await channel.BasicAckAsync(deliveryTag: ea.DeliveryTag, multiple: false);
        logger.LogInformation(
            "Processed and acknowledged event message {MessagingMessageId}.",
            messageId);
    }
    catch (Exception ex)
    {
        logger.LogError(
            ex,
            "Failed to process RabbitMQ message  from {MessagingDestinationName} with routing key {RoutingKey}.",
             optsRabbitSettings.EventQueue,
            ea.RoutingKey);
        throw;
    }
};

await channel.BasicConsumeAsync(optsRabbitSettings.EventQueue, autoAck: false, consumer: consumer);

using var cancellationTokenSource = new CancellationTokenSource();

using var sigTerm = PosixSignalRegistration.Create(
    PosixSignal.SIGTERM,
    context =>
    {
        context.Cancel = true;
        cancellationTokenSource.Cancel();
    });

using var sigInt = PosixSignalRegistration.Create(
    PosixSignal.SIGINT,
    context =>
    {
        context.Cancel = true;
        cancellationTokenSource.Cancel();
    });

logger.LogInformation("Worker started. Waiting for messages.");

try
{
    await Task.Delay(Timeout.Infinite, cancellationTokenSource.Token);
}
catch (OperationCanceledException)
{
    logger.LogInformation("Worker stopping...");
}

logger.LogInformation("Worker stopped.");