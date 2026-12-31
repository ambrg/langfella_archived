import {
    HttpClient,
    HttpHeaders,
  } from '@angular/common/http';
  import { Injectable } from '@angular/core';
  import { Observable } from 'rxjs';
  import serverConfig from "./service-config"

  @Injectable({
    providedIn: 'root',
  })
  export class TranslationService {
    private postTranslateUrl = `${serverConfig.baseUrl}/api/translations` as const;

    constructor(private http: HttpClient) {}



    getTranslation(text:string, source: string, target: string): Observable<any> {
      let headers = new HttpHeaders({
        'Content-Type': 'application/json',
      });

      var request = {
        url: `${this.postTranslateUrl}`,
        headers: headers,
      };

      let translate = {
        word: text,
        sourceLanguage: source,
        targetLanguage: target,
      }

      return this.http.post<any>(request.url, translate, {
        headers: request.headers,
      });
    }
  }
