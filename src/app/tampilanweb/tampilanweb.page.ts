import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/standalone';

@Component({
  selector: 'app-tampilanweb',
  templateUrl: './tampilanweb.page.html',
  styleUrls: ['./tampilanweb.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule]
})
export class TampilanwebPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}