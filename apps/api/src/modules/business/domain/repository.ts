import type {
  BookingRecord,
  BookingSource,
  CreateBookingRequest,
  CreateCustomerRequest,
  CreateProfessionalRequest,
  CreateServiceRequest,
  Customer,
  Professional,
  ServiceItem,
  TimeSlot,
  UpdateServiceRequest,
} from "@flowsync/shared-types";

export interface BusinessRepository {
  // Services
  listServices(organizationId: string, onlyActive?: boolean): Promise<ServiceItem[]>;
  getService(organizationId: string, serviceId: string): Promise<ServiceItem | undefined>;
  createService(organizationId: string, input: CreateServiceRequest): Promise<ServiceItem>;
  updateService(
    organizationId: string,
    serviceId: string,
    input: UpdateServiceRequest,
  ): Promise<ServiceItem>;

  // Professionals
  listProfessionals(organizationId: string, onlyActive?: boolean): Promise<Professional[]>;
  createProfessional(
    organizationId: string,
    input: CreateProfessionalRequest,
  ): Promise<Professional>;

  // Customers
  listCustomers(organizationId: string): Promise<Customer[]>;
  createCustomer(organizationId: string, input: CreateCustomerRequest): Promise<Customer>;

  // Availability & Bookings
  getAvailability(input: {
    organizationId: string;
    date: string;
    serviceId: string;
    professionalId?: string;
  }): Promise<TimeSlot[]>;

  listBookings(organizationId: string, date?: string): Promise<BookingRecord[]>;

  createBooking(
    organizationId: string,
    input: CreateBookingRequest,
    source: BookingSource,
  ): Promise<BookingRecord>;

  cancelBooking(
    organizationId: string,
    bookingId: string,
  ): Promise<BookingRecord>;
}
