import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomerAddress } from './entities/customer-addresses-entity.js';
import { CustomerAddressController } from './customer_addresses.controller.js';
import { CustomerAddressService } from './customer_addresses.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([CustomerAddress])],
  controllers: [CustomerAddressController],
  providers: [CustomerAddressService],
})
export class CustomerAddressesModule {}
