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
import { CustomerAddressService } from './customer_addresses.service.js';
import { CreateCustomerAddressDto } from './dto/create-customer-address-dto.js';
import { UpdateCustomerAddressDto } from './dto/update-customer-address-dto.js';

@Controller('customer-addresses')
export class CustomerAddressController {
  constructor(private readonly service: CustomerAddressService) {}

  @Get()
  findAll(
    @Query('customerId', new ParseUUIDPipe({ optional: true }))
    customerId?: string,
  ) {
    return this.service.findAll(customerId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateCustomerAddressDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCustomerAddressDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
