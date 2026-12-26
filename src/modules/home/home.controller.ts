import { Controller, Get } from '@nestjs/common';
import { Inertia } from 'inertia-nestjs';

import { HomeService } from './home.service.js';

@Controller()
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get()
  @Inertia('Home')
  index() {
    return this.homeService.content();
  }
}
