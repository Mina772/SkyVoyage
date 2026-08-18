import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  flight: null,
  cabin: 'economy',
  passengerCount: 1,
  passengers: [],
  seats: [], // [{ seatId, seatNumber, price }]
  extras: [], // [{ type, quantity }]
  couponCode: '',
  contactEmail: '',
  contactPhone: '',
  quote: null,
  bookingId: null,
  bookingReference: null,
};

const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    startBooking(state, action) {
      const { flight, cabin, passengerCount } = action.payload;
      return {
        ...initialState,
        flight,
        cabin,
        passengerCount: Math.min(9, Math.max(1, passengerCount || 1)),
      };
    },
    setPassengers(state, action) {
      state.passengers = action.payload.passengers;
      state.contactEmail = action.payload.contactEmail;
      state.contactPhone = action.payload.contactPhone;
    },
    setSeats(state, action) {
      state.seats = action.payload;
    },
    setExtras(state, action) {
      state.extras = action.payload;
    },
    setCoupon(state, action) {
      state.couponCode = action.payload;
    },
    setQuote(state, action) {
      state.quote = action.payload;
    },
    setBookingCreated(state, action) {
      state.bookingId = action.payload.bookingId;
      state.bookingReference = action.payload.reference;
    },
    resetBooking() {
      return initialState;
    },
  },
});

export const {
  startBooking,
  setPassengers,
  setSeats,
  setExtras,
  setCoupon,
  setQuote,
  setBookingCreated,
  resetBooking,
} = bookingSlice.actions;
export default bookingSlice.reducer;
