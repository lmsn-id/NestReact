import { Controller, Param } from '@nestjs/common';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import { to_route, view } from '~/support/route/index.js';
import { DashboardService } from './dashboard.service.js';

/** Alamat dan middleware-nya ada di src/routes/web.ts */
@Controller()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  async index(@Http() http: HttpContext) {
    return view('dashboard', await this.dashboardService.overview(http));
  }

  async destroyOthers(@Http() http: HttpContext) {
    await this.dashboardService.revokeOthers(http);
    return to_route('dashboard');
  }

  async destroy(@Param('id') id: string, @Http() http: HttpContext) {
    await this.dashboardService.revoke(id, http);
    return to_route('dashboard');
  }
}
