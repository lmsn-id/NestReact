import { Injectable } from '@nestjs/common';

@Injectable()
export class HomeService {
  /** Data untuk resources/js/pages/Home.tsx, diterima sebagai props */
  content() {
    return {
      description: 'Login, email, dan database siap dipakai.',
    };
  }
}
