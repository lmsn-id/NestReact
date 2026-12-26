import { Controller, Delete, Get, Param, Redirect } from '@nestjs/common';
import { Inertia } from 'inertia-nestjs';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import { RequireVerified } from '~/modules/auth/auth.guards.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
@RequireVerified()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @Inertia('Dashboard')
  index(@Http() http: HttpContext) {
    return this.dashboardService.overview(http);
  }

  @Delete('sessions')
  @Redirect('/dashboard', 303)
  revokeOthers(@Http() http: HttpContext) {
    return this.dashboardService.revokeOthers(http);
  }

  @Delete('sessions/:id')
  @Redirect('/dashboard', 303)
  revoke(@Param('id') id: string, @Http() http: HttpContext) {
    return this.dashboardService.revoke(id, http);
  }
}
