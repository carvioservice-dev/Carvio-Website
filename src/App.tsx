import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, Check,
  CheckCircle2, Clock3, Droplets, Gauge, Headphones, Menu,
  ShieldCheck, Sparkles, SprayCan, Star, Wrench, X,
} from 'lucide-react';
import { api, clearToken, getToken, saveToken, type Appointment, type Customer } from './api';

type View = 'home' | 'services' | 'booking' | 'appointments' | 'login';
const services = [
  { name: 'Signature wash', category: 'CAR WASH', price: 29, duration: '45 min', description: 'A meticulous hand wash, inside and out. The little details make all the difference.', icon: Droplets, color: 'blue' },
  { name: 'Essential service', category: 'MAINTENANCE', price: 89, duration: '1 hr 30 min', description: 'Keep your car feeling new with an oil change, fluid check, and a 20-point inspection.', icon: Gauge, color: 'orange' },
  { name: 'Expert repairs', category: 'REPAIRS', price: 0, duration: 'Varies', description: 'Thoughtful diagnostics and honest repairs from technicians who know their craft.', icon: Wrench, color: 'green' },
];

function App() {
  const [view, setView] = useState<View>('home');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedService, setSelectedService] = useState('Signature wash');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!getToken()) return;
    api.me().then(async ({ customer: currentCustomer }) => {
      setCustomer(currentCustomer);
      const { appointments: currentAppointments } = await api.appointments();
      setAppointments(currentAppointments);
    }).catch(() => {
      clearToken();
      setCustomer(null);
      setAppointments([]);
    });
  }, []);

  const navigate = (next: View) => {
    setView(next);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3500);
  };

  const bookService = (name = 'Signature wash') => {
    setSelectedService(name);
    navigate('booking');
  };

  const handleLogin = async (name: string, email: string, password: string, mode: 'login' | 'register') => {
    const result = mode === 'register'
      ? await api.register(name, email, password)
      : await api.login(email, password);
    saveToken(result.token);
    setCustomer(result.customer);

    const pendingDraft = sessionStorage.getItem('carvio-booking-draft');
    let resultMessage = `Welcome to Carvio, ${result.customer.name.split(' ')[0]}.`;
    if (pendingDraft) {
      try {
        const draft = JSON.parse(pendingDraft) as Pick<Appointment, 'service' | 'date' | 'time' | 'vehicle' | 'address'>;
        await api.createAppointment(draft);
        sessionStorage.removeItem('carvio-booking-draft');
        resultMessage = 'Your appointment is booked. We’ll see you soon!';
      } catch (error) {
        resultMessage = error instanceof Error ? error.message : 'Your booking could not be completed.';
      }
    }
    const { appointments: customerAppointments } = await api.appointments();
    setAppointments(customerAppointments);
    notify(resultMessage);
    navigate('appointments');
  };

  const handleBooking = async (appointment: Pick<Appointment, 'service' | 'date' | 'time' | 'vehicle' | 'address'>) => {
    try {
      await api.createAppointment(appointment);
      const { appointments: customerAppointments } = await api.appointments();
      setAppointments(customerAppointments);
      navigate('appointments');
      notify('Your appointment is booked. We’ll see you soon!');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Your booking could not be completed.');
    }
  };

  const navItems: { label: string; view: View }[] = [
    { label: 'Home', view: 'home' }, { label: 'Services', view: 'services' },
    { label: 'My appointments', view: 'appointments' },
  ];

  return (
    <div className="app-shell">
      <div className="announcement"><span className="announcement-dot" /> A little more care, every mile. <button onClick={() => navigate('services')}>Explore our services <ArrowRight size={13} /></button></div>
      <header className="site-header">
        <button className="brand" onClick={() => navigate('home')} aria-label="Carvio home"><span className="brand-mark"><span /></span><span>carvio<span className="brand-period">.</span></span></button>
        <nav className={mobileOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation">
          {navItems.map(item => <button key={item.view} className={view === item.view ? 'nav-link active' : 'nav-link'} onClick={() => navigate(item.view)}>{item.label}</button>)}
          <button className="mobile-book" onClick={() => bookService()}>Book a visit <ArrowUpRight size={16} /></button>
        </nav>
        <div className="header-actions">
          <button className="login-link" onClick={() => navigate(customer ? 'appointments' : 'login')}>{customer ? <><span className="avatar">{customer.name.charAt(0).toUpperCase()}</span><span>{customer.name.split(' ')[0]}</span></> : 'Log in'}</button>
          <button className="button button-dark header-book" onClick={() => bookService()}>Book a visit <ArrowUpRight size={16} /></button>
          <button className="menu-button" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X /> : <Menu />}</button>
        </div>
      </header>

      <main>
        {view === 'home' && <HomePage onNavigate={navigate} onBook={bookService} />}
        {view === 'services' && <ServicesPage onBook={bookService} />}
        {view === 'booking' && <BookingPage initialService={selectedService} onSubmit={handleBooking} customer={customer} onLogin={() => navigate('login')} />}
        {view === 'appointments' && <AppointmentsPage appointments={appointments} customer={customer} onBook={() => bookService()} onLogin={() => navigate('login')} />}
        {view === 'login' && <LoginPage onLogin={handleLogin} onBack={() => navigate('home')} />}
      </main>

      <Footer onNavigate={navigate} />
      {toast && <div className="toast" role="status"><CheckCircle2 size={18} />{toast}<button aria-label="Dismiss message" onClick={() => setToast('')}><X size={15} /></button></div>}
    </div>
  );
}

function HomePage({ onNavigate, onBook }: { onNavigate: (view: View) => void; onBook: (name?: string) => void }) {
  return <>
    <section className="hero">
      <div className="hero-content">
        <div className="eyebrow"><span className="eyebrow-line" /> CAR CARE, CONSIDERED</div>
        <h1>Your car deserves<br />a <span>better kind</span><br />of care.</h1>
        <p>From the everyday wash to the unexpected repair, we're here to make looking after your car feel effortless.</p>
        <div className="hero-actions"><button className="button button-orange" onClick={() => onBook()}>Find your service <ArrowUpRight size={17} /></button><button className="text-button" onClick={() => onNavigate('services')}>Explore services <ArrowRight size={16} /></button></div>
        <div className="hero-proof"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span className="proof-plus">+</span></div><div><div className="proof-stars"><Star /><Star /><Star /><Star /><Star /></div><p>Loved by 2,400+ local drivers</p></div></div>
      </div>
      <div className="hero-visual">
        <div className="hero-image" role="img" aria-label="Modern car ready for expert care" />
        <div className="image-overlay" />
        <div className="hero-image-label"><span className="label-icon"><Sparkles size={16} /></span><span><strong>Good as new.</strong><small>Every single time.</small></span><ArrowUpRight size={18} /></div>
        <div className="hero-index"><span>01</span><span className="index-line" /><span>03</span></div>
        <div className="vertical-label">MADE FOR THE WAY YOU DRIVE</div>
      </div>
      <div className="hero-scroll"><ArrowDown size={14} /> SCROLL TO EXPLORE</div>
    </section>

    <section className="trust-strip"><div className="trust-item"><ShieldCheck /><span>Certified technicians</span></div><div className="trust-divider" /><div className="trust-item"><Clock3 /><span>On your schedule</span></div><div className="trust-divider" /><div className="trust-item"><BadgeCheck /><span>No-surprise pricing</span></div><div className="trust-divider" /><div className="trust-item"><Headphones /><span>Real people, always</span></div></section>

    <section className="services-section section-pad">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> HERE FOR YOUR EVERY MILE</div><h2>Care that keeps<br />you <span>moving.</span></h2></div><div className="section-intro"><p>Thoughtful service for whatever the road throws your way. Pick what you need, we'll take it from here.</p><button className="text-button" onClick={() => onNavigate('services')}>All services <ArrowRight size={16} /></button></div></div>
      <div className="service-grid">{services.map((service, index) => <ServiceCard key={service.name} service={service} index={index} onBook={onBook} />)}</div>
    </section>

    <section className="promise-section"><div className="promise-image"><div className="promise-note"><Sparkles size={16} /><span>THE CARVIO DIFFERENCE</span></div></div><div className="promise-copy"><div className="eyebrow eyebrow-light"><span className="eyebrow-line" /> A BETTER KIND OF PIT STOP</div><h2>Good service.<br />No <span>second guessing.</span></h2><p>We think taking care of your car should feel good, not like a chore. That's why we've built a more thoughtful kind of auto care — honest advice, skilled hands, and your time always respected.</p><div className="promise-points"><div><Check size={16} /> Upfront, transparent pricing</div><div><Check size={16} /> People who care about your car</div><div><Check size={16} /> Easy booking, zero hassle</div></div><button className="button button-orange" onClick={() => onNavigate('services')}>Get to know us <ArrowRight size={16} /></button></div></section>

    <section className="steps-section section-pad"><div className="eyebrow"><span className="eyebrow-line" /> IT'S REALLY THAT EASY</div><div className="steps-heading"><h2>Three steps.<br /><span>One less thing.</span></h2><p>More time for the drive. Less time figuring out where to go.</p></div><div className="steps-grid"><div className="step"><span className="step-num">01</span><CalendarDays /><h3>Choose your care</h3><p>Pick a service and a time that fits your day.</p></div><div className="step"><span className="step-num">02</span><SprayCan /><h3>Leave it with us</h3><p>Our friendly experts give your car the attention it deserves.</p></div><div className="step"><span className="step-num">03</span><ArrowUpRight /><h3>Back to your day</h3><p>Pick up your car, feeling good and ready for the road.</p></div></div></section>

    <section className="cta-band"><div><div className="eyebrow eyebrow-light"><span className="eyebrow-line" /> YOUR CAR'S NEXT CHAPTER</div><h2>Ready when <span>you are.</span></h2></div><button className="button button-light" onClick={() => onBook()}>Book your first visit <ArrowUpRight size={17} /></button><div className="cta-decoration">C</div></section>
  </>;
}

function ServiceCard({ service, index, onBook }: { service: typeof services[number]; index: number; onBook: (name?: string) => void }) {
  const Icon = service.icon;
  return <article className={`service-card service-${service.color}`}><div className="service-card-top"><span className="service-icon"><Icon size={21} /></span><span className="service-number">0{index + 1}</span></div><span className="service-category">{service.category}</span><h3>{service.name}</h3><p>{service.description}</p><div className="service-card-bottom"><span>{service.price ? `From $${service.price}` : 'Custom quote'} <i /> {service.duration}</span><button aria-label={`Book ${service.name}`} onClick={() => onBook(service.name)}><ArrowUpRight size={19} /></button></div></article>;
}

function ServicesPage({ onBook }: { onBook: (name?: string) => void }) {
  return <section className="inner-page services-page"><div className="eyebrow"><span className="eyebrow-line" /> THE CARVIO MENU</div><h1>A little care goes<br />a <span>long way.</span></h1><p className="inner-lede">Good work, good people, and a car that feels like yours again. Find the care you're looking for.</p><div className="service-grid service-grid-page">{services.map((service, index) => <ServiceCard key={service.name} service={service} index={index} onBook={onBook} />)}</div><div className="service-help"><div><Headphones /><div><strong>Not sure what you need?</strong><span>Tell us what's going on. We'll help you figure it out.</span></div></div><button className="text-button" onClick={() => onBook('Expert repairs')}>Talk to our team <ArrowRight size={16} /></button></div></section>;
}

function BookingPage({ initialService, onSubmit, customer, onLogin }: { initialService: string; onSubmit: (appointment: Pick<Appointment, 'service' | 'date' | 'time' | 'vehicle' | 'address'>) => void; customer: Customer | null; onLogin: () => void }) {
  const [service, setService] = useState(initialService);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [address, setAddress] = useState('');
  const [name, setName] = useState(customer?.name || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [error, setError] = useState('');
  const minDate = new Date().toISOString().slice(0, 10);
  const price = services.find(item => item.name === service)?.price;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if ((!customer && (!name.trim() || !email.trim())) || !vehicle.trim() || !address.trim() || !date || !time) {
      setError('Please complete each field so we can get your visit ready.');
      return;
    }
    if (!customer && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    const appointment = { service, date, time, vehicle, address };
    if (!customer) {
      sessionStorage.setItem('carvio-booking-draft', JSON.stringify(appointment));
      onLogin();
      return;
    }
    onSubmit(appointment);
  };

  return <section className="inner-page booking-page"><div className="eyebrow"><span className="eyebrow-line" /> BOOK A VISIT</div><h1>Let's get your car<br /><span>feeling good.</span></h1><p className="inner-lede">A few details, and you're all set. We'll take it from there.</p><div className="booking-layout"><form className="booking-form" onSubmit={submit} noValidate><div className="form-section-title"><span>01</span><div><h2>What can we help with?</h2><p>Choose the care your car needs.</p></div></div><div className="form-service-options">{services.map(item => <button type="button" className={`form-service-option ${service === item.name ? 'selected' : ''}`} key={item.name} onClick={() => setService(item.name)}><span className="radio-dot" /><span>{item.name}<small>{item.price ? `From $${item.price}` : 'Custom quote'}</small></span></button>)}</div>
    <div className="form-section-title"><span>02</span><div><h2>Pick your time</h2><p>Choose a day and time that works for you.</p></div></div><div className="field-row"><label className="field-label">Date<input aria-label="Appointment date" type="date" min={minDate} value={date} onChange={event => setDate(event.target.value)} required /></label><label className="field-label">Time<select aria-label="Appointment time" value={time} onChange={event => setTime(event.target.value)} required><option value="">Select a time</option><option>9:00 AM</option><option>10:30 AM</option><option>12:00 PM</option><option>1:30 PM</option><option>3:00 PM</option><option>4:30 PM</option></select></label></div>
    <div className="form-section-title"><span>03</span><div><h2>Tell us about your car</h2><p>So our team can be ready for you.</p></div></div><label className="field-label">Vehicle make & model<input value={vehicle} onChange={event => setVehicle(event.target.value)} placeholder="e.g. 2022 Volvo XC60" required /></label><label className="field-label">Service address<textarea value={address} onChange={event => setAddress(event.target.value)} placeholder="Street address, city, state, ZIP / postal code" rows={3} required /></label>
    <div className="form-section-title"><span>04</span><div><h2>Who should we expect?</h2><p>We'll send your appointment details here.</p></div></div><div className="field-row"><label className="field-label">Your name<input autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Alex Morgan" readOnly={Boolean(customer)} required /></label><label className="field-label">Email address<input autoComplete="email" type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="alex@example.com" readOnly={Boolean(customer)} required /></label></div>{!customer && <p className="booking-signin-note">Sign in or create an account to confirm your appointment. Your booking details are kept while you do.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}<button className="button button-orange booking-submit" type="submit">Confirm appointment <ArrowUpRight size={17} /></button><p className="form-terms">No payment needed today. You can reschedule any time.</p></form>
    <aside className="booking-summary"><div className="summary-top"><span className="summary-tag"><Sparkles size={13} /> YOUR VISIT</span><h3>A little care<br />goes a long way.</h3><p>Good people, thoughtful service, and a car ready for the road.</p></div><div className="summary-details"><div><span>Selected service</span><strong>{service}</strong></div><div><span>Starting at</span><strong>{price ? `$${price}` : 'Custom quote'}</strong></div><div><span>Appointment</span><strong>{date && time ? `${new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${time}` : 'Choose a date & time'}</strong></div></div><div className="summary-foot"><ShieldCheck size={17} /><span>Honest work. No surprises. That's the Carvio promise.</span></div><div className="summary-decoration">C</div></aside></div></section>;
}

function AppointmentsPage({ appointments, customer, onBook, onLogin }: { appointments: Appointment[]; customer: Customer | null; onBook: () => void; onLogin: () => void }) {
  const [tab, setTab] = useState<'upcoming' | 'completed'>('upcoming');
  const visible = useMemo(() => appointments.filter(item => item.status === tab), [appointments, tab]);
  return <section className="inner-page appointments-page"><div className="eyebrow"><span className="eyebrow-line" /> YOUR CARVIO SPACE</div><div className="appointment-heading"><div><h1>{customer ? <>Good to see you,<br /><span>{customer.name.split(' ')[0]}.</span></> : <>Your car's care,<br /><span>all in one place.</span></>}</h1><p className="inner-lede">Keep track of what's coming up and all the care your car has had.</p></div><button className="button button-orange" onClick={onBook}>Book a visit <ArrowUpRight size={17} /></button></div>
    {!customer && <div className="login-nudge"><span className="nudge-icon"><ShieldCheck /></span><div><strong>Make it personal</strong><p>Log in to keep all your appointments together and book in just a few clicks.</p></div><button className="text-button" onClick={onLogin}>Log in <ArrowRight size={15} /></button></div>}
    <div className="appointment-tabs"><button onClick={() => setTab('upcoming')} className={tab === 'upcoming' ? 'selected' : ''}>Upcoming <span>{appointments.filter(item => item.status === 'upcoming').length}</span></button><button onClick={() => setTab('completed')} className={tab === 'completed' ? 'selected' : ''}>Past visits <span>{appointments.filter(item => item.status === 'completed').length}</span></button></div>
    {visible.length ? <div className="appointment-list">{visible.map(item => <AppointmentCard key={item.id} appointment={item} />)}</div> : <div className="empty-appointments"><div className="empty-icon"><CalendarDays /></div><h2>Nothing on the calendar. Yet.</h2><p>{tab === 'upcoming' ? 'When your next visit is booked, it will show up right here.' : 'Your completed visits will be saved here for next time.'}</p>{tab === 'upcoming' && <button className="button button-dark" onClick={onBook}>Find your service <ArrowRight size={16} /></button>}</div>}
    <div className="appointment-note"><ShieldCheck size={17} /><span>Need to make a change? Reach out and a real person will help you out.</span><button onClick={() => window.location.href = 'mailto:hello@carvio.example'}>Get in touch <ArrowUpRight size={14} /></button></div></section>;
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const appointmentDate = new Date(`${appointment.date}T12:00:00`);
  return <article className="appointment-card"><div className="appointment-date"><span>{appointmentDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</span><strong>{appointmentDate.getDate()}</strong><small>{appointmentDate.toLocaleDateString('en-US', { weekday: 'short' })}</small></div><div className="appointment-main"><div className="appointment-card-top"><span className={`appointment-status status-${appointment.status}`}><i />{appointment.status === 'upcoming' ? 'Confirmed' : 'Completed'}</span><span className="appointment-id">{appointment.id}</span></div><h3>{appointment.service}</h3><p><span>{appointment.vehicle}</span><i />{appointment.time}</p><small className="appointment-address">{appointment.address}</small></div><button className="appointment-arrow" aria-label="View appointment details"><ArrowUpRight size={19} /></button></article>;
}

function LoginPage({ onLogin, onBack }: { onLogin: (name: string, email: string, password: string, mode: 'login' | 'register') => Promise<void>; onBack: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (mode === 'register' && name.trim().length < 2) { setError('Please enter your name.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Enter a valid email address.'); return; }
    if (password.length < 8) { setError('Your password must be at least 8 characters.'); return; }
    setSubmitting(true);
    try { await onLogin(name.trim(), email.trim(), password, mode); }
    catch (loginError) { setError(loginError instanceof Error ? loginError.message : 'Could not sign in. Please try again.'); }
    finally { setSubmitting(false); }
  };
  return <section className="login-page"><div className="login-art"><div className="login-art-image"/><div className="login-art-overlay"/><button className="back-link" onClick={onBack}><ArrowRight className="back-arrow" size={16} /> Back to Carvio</button><div className="login-quote"><span>“</span><p>It's the kind of care<br />that makes you love<br />your car all over again.</p><small>THE CARVIO WAY</small></div><div className="login-art-brand">carvio<span>.</span></div></div><div className="login-panel"><div className="login-form-wrap"><span className="login-badge"><ShieldCheck size={15} /> YOUR CARVIO ACCOUNT</span><h1>{mode === 'login' ? <>Welcome<br /><span>back.</span></> : <>Let's get<br /><span>started.</span></>}</h1><p>{mode === 'login' ? "Log in to see what's next for your car." : 'Create an account to keep your appointments together.'}</p><form onSubmit={submit} noValidate>{mode === 'register' && <label className="field-label">Your name<input autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Alex Morgan" required /></label>}<label className="field-label">Email address<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="alex@example.com" required /></label><label className="field-label">Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters" minLength={8} required /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-orange login-submit" type="submit" disabled={submitting}>{submitting ? 'Please wait…' : mode === 'login' ? 'Log in to your account' : 'Create your account'} <ArrowRight size={16} /></button></form><div className="login-disclaimer"><ShieldCheck size={15} /><span>Your password is securely hashed before it is stored.</span></div><p className="login-switch">{mode === 'login' ? 'New to Carvio?' : 'Already have an account?'} <button onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }}>{mode === 'login' ? 'Create an account' : 'Log in'}</button></p></div></div></section>;
}

function Footer({ onNavigate }: { onNavigate: (view: View) => void }) {
  return <footer className="site-footer"><div className="footer-main"><div className="footer-brand-col"><button className="brand brand-footer" onClick={() => onNavigate('home')}><span className="brand-mark"><span /></span><span>carvio<span className="brand-period">.</span></span></button><p>Thoughtful car care for wherever the road takes you.</p><div className="footer-social"><span>IN</span><span>IG</span><span>FB</span></div></div><div className="footer-column"><span className="footer-label">EXPLORE</span><button onClick={() => onNavigate('services')}>Our services</button><button onClick={() => onNavigate('booking')}>Book a visit</button><button onClick={() => onNavigate('appointments')}>My appointments</button></div><div className="footer-column"><span className="footer-label">WE'RE HERE</span><span>Mon–Sat, 8am–6pm</span><span>Sunday, 9am–3pm</span><a href="mailto:hello@carvio.example">hello@carvio.example</a></div><div className="footer-note"><div className="footer-note-mark"><Sparkles size={18} /></div><p>Life's too short for a car you don't love driving.</p><span>— THE CARVIO TEAM</span></div></div><div className="footer-bottom"><span>© 2026 Carvio. Made for the miles ahead.</span><span>Good care travels.</span></div></footer>;
}

export default App;
