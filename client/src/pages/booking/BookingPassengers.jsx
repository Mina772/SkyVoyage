import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Navigate } from 'react-router-dom';
import { UserRound, BookmarkPlus } from 'lucide-react';
import BookingSteps from '../../components/booking/BookingSteps.jsx';
import FlightSummaryCard from '../../components/booking/FlightSummaryCard.jsx';
import { setPassengers } from '../../features/booking/bookingSlice.js';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { Field } from '../../components/ui/index.jsx';

const emptyPassenger = () => ({
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: 'male',
  nationality: '',
  passportNumber: '',
  email: '',
  phone: '',
  type: 'adult',
});

export default function BookingPassengers() {
  useSeo({ title: 'Passenger details' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const booking = useSelector((s) => s.booking);
  const user = useSelector((s) => s.auth.user);
  const { data: saved } = useApi('/users/passengers');

  const [forms, setForms] = useState([]);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!booking.flight) return;
    setForms(
      Array.from({ length: booking.passengerCount }, (_, i) =>
        booking.passengers[i] ? { ...emptyPassenger(), ...booking.passengers[i] } : emptyPassenger()
      )
    );
    setContactEmail(booking.contactEmail || user?.email || '');
    setContactPhone(booking.contactPhone || user?.phone || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!booking.flight) return <Navigate to="/" replace />;

  const setField = (index, key, value) => {
    setForms((prev) => prev.map((p, i) => (i === index ? { ...p, [key]: value } : p)));
  };

  const applySaved = (index, savedId) => {
    const sp = (saved || []).find((p) => p._id === savedId);
    if (!sp) return;
    setForms((prev) =>
      prev.map((p, i) =>
        i === index
          ? {
              ...p,
              firstName: sp.firstName,
              lastName: sp.lastName,
              dateOfBirth: sp.dateOfBirth ? sp.dateOfBirth.slice(0, 10) : '',
              gender: sp.gender,
              nationality: sp.nationality,
              passportNumber: sp.passportNumber || '',
              email: sp.email || '',
              phone: sp.phone || '',
            }
          : p
      )
    );
  };

  const validate = () => {
    const errs = {};
    forms.forEach((p, i) => {
      if (!p.firstName.trim()) errs[`${i}.firstName`] = 'First name is required.';
      if (!p.lastName.trim()) errs[`${i}.lastName`] = 'Last name is required.';
      if (!p.dateOfBirth) errs[`${i}.dateOfBirth`] = 'Date of birth is required.';
      else if (new Date(p.dateOfBirth) > new Date()) errs[`${i}.dateOfBirth`] = 'Date of birth must be in the past.';
      if (!p.nationality.trim()) errs[`${i}.nationality`] = 'Nationality is required.';
      if (p.passportNumber && !/^[a-zA-Z0-9]{1,20}$/.test(p.passportNumber))
        errs[`${i}.passportNumber`] = 'Passport number must be alphanumeric.';
    });
    if (!/^\S+@\S+\.\S+$/.test(contactEmail)) errs.contactEmail = 'A valid contact email is required.';
    if (!contactPhone || contactPhone.trim().length < 6) errs.contactPhone = 'A valid contact phone is required.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    dispatch(setPassengers({ passengers: forms, contactEmail, contactPhone }));
    navigate('/booking/seats');
  };

  return (
    <div className="container-page max-w-6xl py-8">
      <BookingSteps current={0} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <form onSubmit={submit} className="space-y-6" noValidate>
          {forms.map((p, i) => (
            <section key={i} className="card p-6" aria-labelledby={`pax-${i}-heading`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 id={`pax-${i}-heading`} className="flex items-center gap-2 font-semibold text-slate-900">
                  <UserRound className="h-5 w-5 text-brand-600" />
                  Passenger {i + 1}
                </h2>
                {saved?.length > 0 && (
                  <div className="flex items-center gap-2">
                    <BookmarkPlus className="h-4 w-4 text-slate-400" />
                    <label htmlFor={`saved-${i}`} className="sr-only">Use saved passenger</label>
                    <select
                      id={`saved-${i}`}
                      className="input w-auto py-1.5 text-sm"
                      defaultValue=""
                      onChange={(e) => applySaved(i, e.target.value)}
                    >
                      <option value="" disabled>Use saved passenger…</option>
                      {saved.map((sp) => (
                        <option key={sp._id} value={sp._id}>
                          {sp.firstName} {sp.lastName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="First name" htmlFor={`p${i}-first`} error={errors[`${i}.firstName`]}>
                  <input id={`p${i}-first`} className="input" maxLength={60} value={p.firstName} onChange={(e) => setField(i, 'firstName', e.target.value)} />
                </Field>
                <Field label="Last name" htmlFor={`p${i}-last`} error={errors[`${i}.lastName`]}>
                  <input id={`p${i}-last`} className="input" maxLength={60} value={p.lastName} onChange={(e) => setField(i, 'lastName', e.target.value)} />
                </Field>
                <Field label="Date of birth" htmlFor={`p${i}-dob`} error={errors[`${i}.dateOfBirth`]}>
                  <input id={`p${i}-dob`} type="date" className="input" max={new Date().toISOString().slice(0, 10)} value={p.dateOfBirth} onChange={(e) => setField(i, 'dateOfBirth', e.target.value)} />
                </Field>
                <Field label="Gender" htmlFor={`p${i}-gender`}>
                  <select id={`p${i}-gender`} className="input" value={p.gender} onChange={(e) => setField(i, 'gender', e.target.value)}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
                <Field label="Nationality" htmlFor={`p${i}-nat`} error={errors[`${i}.nationality`]}>
                  <input id={`p${i}-nat`} className="input" maxLength={60} placeholder="e.g. Egyptian" value={p.nationality} onChange={(e) => setField(i, 'nationality', e.target.value)} />
                </Field>
                <Field label="Passport / national ID (optional)" htmlFor={`p${i}-passport`} error={errors[`${i}.passportNumber`]}>
                  <input id={`p${i}-passport`} className="input" maxLength={20} value={p.passportNumber} onChange={(e) => setField(i, 'passportNumber', e.target.value)} />
                </Field>
              </div>
            </section>
          ))}

          <section className="card p-6" aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="mb-4 font-semibold text-slate-900">Contact details</h2>
            <p className="mb-4 text-sm text-slate-500">
              Your booking confirmation and any schedule changes will be sent here.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Contact email" htmlFor="contact-email" error={errors.contactEmail}>
                <input id="contact-email" type="email" className="input" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </Field>
              <Field label="Contact phone" htmlFor="contact-phone" error={errors.contactPhone}>
                <input id="contact-phone" type="tel" className="input" placeholder="+20 100 123 4567" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
              </Field>
            </div>
          </section>

          <div className="flex justify-end">
            <button type="submit" className="btn-primary px-8">Continue to seats</button>
          </div>
        </form>

        <FlightSummaryCard />
      </div>
    </div>
  );
}
