import { Controller, Param } from '@nestjs/common';

import { to_route, view } from '~/support/route/index.js';
import { DashboardService } from './dashboard.service.js';

/** Alamat dan middleware-nya ada di src/routes/web.ts */
@Controller()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  async index() {
    return view('dashboard', await this.dashboardService.overview());
  }

  async destroyOthers() {
    await this.dashboardService.revokeOthers();
    return to_route('dashboard');
  }

  async destroy(@Param('id') id: string) {
    await this.dashboardService.revoke(id);
    return to_route('dashboard');
  }
}
