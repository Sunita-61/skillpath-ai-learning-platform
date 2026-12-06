import { Controller, Get, Param, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CertificatesService } from './certificates.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Certificates')
@Controller('certificates')
export class CertificatesController {
  constructor(private certificatesService: CertificatesService) {}

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getMyCertificates(@CurrentUser() user: AuthUser) {
    return this.certificatesService.getMyCertificates(user.id);
  }

  @Post('issue/:courseId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  issueCertificate(@Param('courseId') courseId: string, @CurrentUser() user: AuthUser) {
    return this.certificatesService.issueCertificate(user.id, courseId);
  }

  @Get('verify/:code')
  verifyCertificate(@Param('code') code: string) {
    return this.certificatesService.verifyByCode(code);
  }

  @Get(':id/download')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async downloadCertificate(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
  ) {
    const { buffer, filename } = await this.certificatesService.generatePdfBuffer(
      id,
      user.id,
      user.role,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
    });
    res.send(buffer);
  }
}
