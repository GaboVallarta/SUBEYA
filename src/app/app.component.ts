import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { TutorialOverlayComponent } from './components/tutorial-overlay/tutorial-overlay.component';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [IonApp, IonRouterOutlet, TutorialOverlayComponent],
})
export class AppComponent {
  constructor() {}
}