import { AfterViewInit, Component, ElementRef, EventEmitter, Output, ViewChild } from '@angular/core';
import { ArticleService } from '../../shared/services/articles.service';
import { Router } from '@angular/router';
import { errorMessage } from '../../shared/services/error-message';

// The backend refuses larger files
const MAX_FILE_SIZE = 50 * 1024 * 1024;

@Component({
  selector: 'app-import-articles',
  standalone: true,
  templateUrl: './import-articles.component.html',
  styleUrl: './import-articles.component.scss'
})
export class ImportArticlesComponent implements AfterViewInit {
  @ViewChild('dialog') dialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('dropArea') dropArea!: ElementRef<HTMLDivElement>;
  error: string = "";
  loading: boolean = false;

  @Output() closingEvent = new EventEmitter<boolean>();

  constructor(
    private articleService: ArticleService,
    private router: Router
  ) {}

  ngAfterViewInit() {
    this.dialog.nativeElement.showModal();
  }

  fileChanged(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Otherwise choosing the same file again doesn't fire "change"
    input.value = '';
    this.uploadFile(file);
  }

  uploadFile(file: File | undefined) {
    if (!file || this.loading) {
      return;
    }

    // Not every system knows the MIME type of EPUB files, so the name decides
    if (!file.name.toLowerCase().endsWith('.epub')) {
      this.error = 'Please choose an EPUB file.';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      this.error = 'This file is too large. The limit is 50 MB.';
      return;
    }

    this.error = '';
    this.loading = true;
    const formData = new FormData();
    formData.append('file', file);

    this.articleService.importEpubFromFile(formData).subscribe({
      next: (response) => {
        this.loading = false;
        this.router.navigate(['/app/read', response.id], { state: { title: response.title } });
      },
      error: (err) => {
        this.loading = false;
        this.error = errorMessage(err);
      }
    });
  }

  handleDragOver(event: DragEvent) {
    // Without this the browser doesn't allow dropping here and never fires "drop"
    event.preventDefault();
    this.highlightDropArea();
  }

  highlightDropArea() {
    this.dropArea.nativeElement.classList.add('is-active');
  }

  unhighlightDropArea() {
    this.dropArea.nativeElement.classList.remove('is-active');
  }

  handleDrop(event: DragEvent) {
    event.preventDefault();
    this.unhighlightDropArea();
    this.uploadFile(event.dataTransfer?.files[0]);
  }

  /** The dialog fills its box with its content, so a click on the dialog itself is outside of it. */
  onBackdrop(event: MouseEvent) {
    if (event.target === this.dialog.nativeElement) {
      this.dialog.nativeElement.close();
    }
  }

  close() {
    this.closingEvent.emit(true);
  }
}
