import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ShipmentService } from './shipments.service.js';
import { CreateShipmentDto } from './dto/create-shipment-dto.js';
import { UpdateShipmentDto } from './dto/update-shipment-dto.js';
import { UpdateShipmentStatusDto } from './dto/update-shipment-status-dto.js';
import { QueryShipmentDto } from './dto/query-shipment-dto.js';

@Controller('shipments')
export class ShipmentController {
  constructor(private readonly service: ShipmentService) {}

  @Get()
  findAll(@Query() query: QueryShipmentDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateShipmentDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateShipmentDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateShipmentStatusDto,
  ) {
    return this.service.updateStatus(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
