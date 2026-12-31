import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { ArticleService } from '../../shared/services/articles.service';
import { ImportArticlesComponent } from './import-articles.component';

describe('ImportArticlesComponent', () => {
  let component: ImportArticlesComponent;
  let fixture: ComponentFixture<ImportArticlesComponent>;
  let articleService: jasmine.SpyObj<ArticleService>;

  beforeEach(async () => {
    articleService = jasmine.createSpyObj<ArticleService>('ArticleService', ['importEpubFromFile']);
    articleService.importEpubFromFile.and.returnValue(of());

    await TestBed.configureTestingModule({
      imports: [ImportArticlesComponent],
      providers: [provideRouter([]), { provide: ArticleService, useValue: articleService }]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ImportArticlesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should accept an epub dragged onto the drop area', () => {
    const dropArea: HTMLElement = fixture.nativeElement.querySelector('.file-drop-area');
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(['book'], 'book.epub', { type: 'application/epub+zip' }));
    const drag = (type: string) => new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer });

    // The browser only allows a drop if dragover was cancelled
    const dragover = drag('dragover');
    dropArea.dispatchEvent(dragover);
    expect(dragover.defaultPrevented).toBeTrue();
    expect(dropArea.classList).toContain('is-active');

    dropArea.dispatchEvent(drag('drop'));
    expect(articleService.importEpubFromFile).toHaveBeenCalledTimes(1);
    expect(dropArea.classList).not.toContain('is-active');
  });

  const shownError = () => {
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.error')?.textContent;
  };

  it('should accept an epub whose type the system does not know', () => {
    component.uploadFile(new File(['book'], 'Book.EPUB'));
    expect(articleService.importEpubFromFile).toHaveBeenCalledTimes(1);
  });

  it('should refuse other files and files that are too large', () => {
    component.uploadFile(new File(['text'], 'notes.txt'));
    expect(shownError()).toBe('Please choose an EPUB file.');

    const large = new File(['book'], 'book.epub');
    Object.defineProperty(large, 'size', { value: 50 * 1024 * 1024 + 1 });
    component.uploadFile(large);
    expect(shownError()).toBe('This file is too large. The limit is 50 MB.');

    expect(articleService.importEpubFromFile).not.toHaveBeenCalled();
  });

  it('should show why a book was refused', () => {
    articleService.importEpubFromFile.and.returnValue(throwError(() => new HttpErrorResponse({
      status: 400, error: { message: 'This file is not a valid EPUB book' },
    })));
    component.uploadFile(new File(['book'], 'book.epub'));
    expect(shownError()).toBe('This file is not a valid EPUB book');
    expect(component.loading).toBeFalse();
  });
});
