using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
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
    using var serviceProvider = services.BuildServiceProvider();
 
    Console.WriteLine($"Connecting to RabbitMQ at {optsRabbitSettings.HostName}:{optsRabbitSettings.Port} with user {optsRabbitSettings.UserName}");    
    var factory = new ConnectionFactory() { HostName = optsRabbitSettings.HostName, Port = optsRabbitSettings.Port, UserName = optsRabbitSettings.UserName, Password = optsRabbitSettings.Password, VirtualHost = "/" };
          
using var connection = await factory.CreateConnectionAsync();
using var channel = await connection.CreateChannelAsync();
    
await channel.QueueDeclareAsync(queue: optsRabbitSettings.EventQueue, durable: true, exclusive: false,
    autoDelete: false, arguments: new Dictionary<string, object?> { { "x-queue-type", "classic" } });

await channel.BasicQosAsync(prefetchSize: 0, prefetchCount: 1, global: false);

Console.WriteLine(" [*] Waiting for messages.");

var consumer = new AsyncEventingBasicConsumer(channel);
consumer.ReceivedAsync += async (model, ea) =>
{
    byte[] body = ea.Body.ToArray();
    var message = Encoding.UTF8.GetString(body);
    var routingKey = ea.RoutingKey;
    Console.WriteLine($" [x] Received {message}");
    Console.WriteLine($" [x] Routing key: {routingKey}");

    var msg = JsonSerializer.Deserialize<Message>(message)
        ?? throw new JsonException("The message payload is empty or invalid.");
    Console.WriteLine($" [x] Message ID: {msg.MessageId}, Timestamp: {msg.Timestamp}");
    Console.WriteLine($" [x] Event: {msg.Data.EventId}, Person: {msg.Data.PersonId}");

    using var scope = serviceProvider.CreateScope();
    var eventService = scope.ServiceProvider.GetRequiredService<EventService>();
    await eventService.ProcessEventAsync(msg, ea.RoutingKey);

    Console.WriteLine(" [x] Done");

    // here channel could also be accessed as ((AsyncEventingBasicConsumer)sender).Channel
    await channel.BasicAckAsync(deliveryTag: ea.DeliveryTag, multiple: false);
};

await channel.BasicConsumeAsync(optsRabbitSettings.EventQueue, autoAck: false, consumer: consumer);

Console.WriteLine(" Press [enter] to exit.");
Console.ReadLine();