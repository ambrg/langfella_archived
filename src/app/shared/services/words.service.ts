import {
    HttpClient,
    HttpHeaders,
  } from '@angular/common/http';
  import { Injectable } from '@angular/core';
  import { Word } from '../models/articles';
  import { UserWord } from '../models/word';
  import serverConfig from "./service-config"

  @Injectable({
    providedIn: 'root',
  })
  export class WordsService {
    private wordsUrl = `${serverConfig.baseUrl}/api/words` as const;

    constructor(private http: HttpClient){}

    postWord(word: UserWord){
      let headers = new HttpHeaders({
        'Content-Type': 'application/json',
      });

      var request = {
        url: `${this.wordsUrl}`,
        headers: headers,
      };

      return this.http.post<any>(request.url, word, {
        headers: request.headers,
      });

    }

    getWords(){
      let headers = new HttpHeaders({
        'Content-Type': 'application/json',
      });

      var request = {
        url: `${this.wordsUrl}`,
        headers: headers,
      };

      return this.http.get<any>(request.url, {
        headers: request.headers,
      });
    }

    addSentence(id: string, sentence: string) {
      return this.http.put<Word>(`${this.wordsUrl}/${id}`, { exampleSentencesToAdd: [sentence] });
    }

    /** Plans when the word comes back, depending on whether the user knew it. */
    reviewWord(id: string, known: boolean) {
      return this.http.post<Word>(`${this.wordsUrl}/${id}/reviews`, { known });
    }

    deleteWord(id:string){
      let headers = new HttpHeaders({
        'Content-Type': 'application/json',
      });

      var request = {
        url: `${this.wordsUrl}`,
        headers: headers,
      };

      return this.http.delete<any>(request.url+"/"+id, {
        headers: request.headers,
      });
    }

  }
