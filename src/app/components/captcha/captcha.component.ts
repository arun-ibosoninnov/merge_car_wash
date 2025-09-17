import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-captcha',
  templateUrl: './captcha.component.html',
  standalone: true,
  imports: [CommonModule],
  styleUrls: ['./captcha.component.scss']
})
export class CaptchaComponent implements AfterViewInit {
  @ViewChild('canvas') canvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('captchaInput') captchaInput!: ElementRef<HTMLInputElement>;
  @Output() captchaStatus = new EventEmitter<boolean>();
  private ctx!: CanvasRenderingContext2D;
  private captchaText: string = '';
  public captchaError: boolean = false;
  

  constructor() { }

  ngAfterViewInit(): void {
    const canvasEl = this.canvas.nativeElement;
    const context = canvasEl.getContext('2d');
    if (context) {
      this.ctx = context;
      this.generateCaptcha();
    }
  }

  generateCaptcha() {
    this.captchaText = this.generateRandomText();
    this.drawCaptcha(this.captchaText);
    // Clear the input field when generating new captcha
    if (this.captchaInput?.nativeElement) {
      this.captchaInput.nativeElement.value = '';
    }
  }

  private generateRandomText(length: number = 6): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private drawCaptcha(text: string) {
    if (!this.ctx) {
        return;
    }
    this.ctx.clearRect(0, 0, this.canvas.nativeElement.width, this.canvas.nativeElement.height);
    this.ctx.font = '24px Arial';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.canvas.nativeElement.width, this.canvas.nativeElement.height);

    for (let i = 0; i < text.length; i++) {
      this.ctx.save();
      this.ctx.translate(20 * i + 10, 30);
      this.ctx.rotate((Math.random() - 0.5) * 0.4);
      this.ctx.fillStyle = this.getRandomColor();
      this.ctx.fillText(text[i], 0, 0);
      this.ctx.restore();
    }

    for (let i = 0; i < 5; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(Math.random() * 120, Math.random() * 40);
      this.ctx.lineTo(Math.random() * 120, Math.random() * 40);
      this.ctx.strokeStyle = this.getRandomColor();
      this.ctx.stroke();
    }
  }

  private getRandomColor(): string {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  verifyCaptcha(userInput: string): boolean {
    if (userInput.toLowerCase() === this.captchaText.toLowerCase()) {
      this.captchaError = false;
      this.captchaStatus.emit(true);
      return true;
    } else {
      this.captchaError = true;
      this.captchaStatus.emit(false);
      this.generateCaptcha();
      return false;
    }
  }
}
