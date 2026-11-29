import { Component, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MainContentComponent } from './components/main-content/main-content.component';
import { EventsDashboardComponent } from './components/events-dashboard/events-dashboard.component';

const routes: Routes = [
  {path:":eventType", component: MainContentComponent},
  {path:"", component: EventsDashboardComponent}
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
