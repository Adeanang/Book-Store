import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipment } from './entities/shipment-entity.js';
import { ShipmentController } from './shipments.controller.js';
import { ShipmentService } from './shipments.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Shipment])],
  controllers: [ShipmentController],
  providers: [ShipmentService],
})
export class ShipmentsModule {}
