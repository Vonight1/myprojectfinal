import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, Navigate, Outlet } from 'react-router-dom';
import axios from 'axios';

import { 
  Briefcase, 
  Home as HomeIcon, 
  LogOut, 
  PlusCircle, 
  Users, 
  Building, 
  Search,
  XCircle,
  Menu,
  X,
  MapPin,
  DollarSign
} from 'lucide-react';

/**
 * ===================================================================================
 * CONFIGURATION & TYPES
 * ===================================================================================
 */

const API_URL = "http://localhost:8080/api";

// --- Types matching Go Backend ---

export type UserRole = 'applicant' | 'company' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  token?: string;
}

export interface Job {
  ID: number;         // Go GORM uses ID
  title: string;
  companyName: string;
  companyId: number;
  location: string;
  salary: string;
  type: string;
  description: string;
  CreatedAt?: string;
}

/**
 * ===================================================================================
 * AXIOS CLIENT SETUP
 * ===================================================================================
 */
const axiosClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor: Add Token to every request
axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor: Handle Token Expiry (401)
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Optional: Redirect logic here
    }
    return Promise.reject(error);
  }
);

/**
 * ===================================================================================
 * CONTEXT (AuthContext)
 * ===================================================================================
 */
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (name: string, email: string, pass: string, role: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check local storage on load
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse user data");
        localStorage.clear();
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, pass: string) => {
    try {
      const res = await axiosClient.post('/auth/login', { email, password: pass });
      const { token, user } = res.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);
    } catch (error: any) {
      console.error("Login Error:", error.response?.data);
      throw new Error(error.response?.data?.error || 'Login failed');
    }
  };

  const register = async (name: string, email: string, pass: string, role: string) => {
    try {
      await axiosClient.post('/auth/register', { name, email, password: pass, role });
    } catch (error: any) {
      console.error("Register Error:", error.response?.data);
      throw new Error(error.response?.data?.error || 'Registration failed');
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.clear();
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

/**
 * ===================================================================================
 * COMPONENTS
 * ===================================================================================
 */

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate('/auth/login');
  };

  return (
    <nav className="bg-slate-900 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center cursor-pointer" onClick={() => navigate('/')}>
            <Briefcase className="h-8 w-8 text-emerald-400 mr-2" />
            <span className="font-bold text-xl tracking-tight">PartTime<span className="text-emerald-400">Hub</span></span>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-4">
            <Link to="/" className="hover:text-emerald-400 transition flex items-center gap-1"><HomeIcon size={18}/> Home</Link>
            
            {user ? (
              <>
                <Link to="/jobs" className="hover:text-emerald-400 transition">Browse Jobs</Link>
                {user.role === 'company' && <Link to="/company/dashboard" className="hover:text-emerald-400 transition">Dashboard</Link>}
                
                <div className="flex items-center gap-3 ml-4 bg-slate-800 py-1 px-3 rounded-full">
                  <span className="text-sm text-slate-300">Hi, {user.name}</span>
                  <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-md text-sm transition flex items-center gap-1">
                    <LogOut size={16}/> Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="space-x-2">
                <Link to="/auth/login" className="hover:text-emerald-400 transition">Login</Link>
                <Link to="/auth/register" className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-md transition">Register</Link>
              </div>
            )}
          </div>
          
          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)} className="text-slate-300 hover:text-white focus:outline-none">
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu (Full Implementation) */}
      {isOpen && (
        <div className="md:hidden bg-slate-800 px-2 pt-2 pb-3 space-y-1 sm:px-3 shadow-xl">
           <Link to="/" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-md text-base font-medium hover:bg-slate-700 flex items-center gap-2">
             <HomeIcon size={18}/> Home
           </Link>
           {user ? (
             <>
               <Link to="/jobs" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-md text-base font-medium hover:bg-slate-700 flex items-center gap-2">
                 <Briefcase size={18}/> Browse Jobs
               </Link>
               {user.role === 'company' && (
                 <Link to="/company/dashboard" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-md text-base font-medium hover:bg-slate-700 flex items-center gap-2">
                   <Building size={18}/> Dashboard
                 </Link>
               )}
               <div className="border-t border-slate-700 mt-2 pt-2 pb-1">
                 <div className="px-3 text-sm text-slate-400 mb-2">Signed in as {user.name}</div>
                 <button onClick={handleLogout} className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-red-400 hover:bg-slate-700 flex items-center gap-2">
                   <LogOut size={18}/> Logout
                 </button>
               </div>
             </>
           ) : (
             <div className="grid grid-cols-2 gap-2 mt-4">
                <Link to="/auth/login" onClick={() => setIsOpen(false)} className="text-center block px-3 py-2 rounded-md bg-slate-700 hover:bg-slate-600">Login</Link>
                <Link to="/auth/register" onClick={() => setIsOpen(false)} className="text-center block px-3 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white">Register</Link>
             </div>
           )}
        </div>
      )}
    </nav>
  );
};

const JobCard = ({ job, isCompanyView = false }: { job: Job, isCompanyView?: boolean }) => (
  <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition border border-slate-100 p-6 flex flex-col h-full">
    <div className="flex justify-between items-start mb-4">
      <div>
        <h3 className="text-lg font-bold text-slate-800">{job.title}</h3>
        <p className="text-slate-500 text-sm flex items-center gap-1">
          <Building size={14}/> {job.companyName}
        </p>
      </div>
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
        job.type === 'Part-time' ? 'bg-blue-100 text-blue-700' : 
        job.type === 'Full-time' ? 'bg-emerald-100 text-emerald-700' : 'bg-purple-100 text-purple-700'
      }`}>
        {job.type}
      </span>
    </div>
    
    <div className="space-y-2 mb-6 flex-grow">
      <p className="text-sm text-slate-600 flex items-center gap-2">
        <DollarSign size={16} className="text-emerald-500"/> {job.salary}
      </p>
      <p className="text-sm text-slate-600 flex items-center gap-2">
        <MapPin size={16} className="text-emerald-500"/> {job.location}
      </p>
      <p className="text-sm text-slate-500 line-clamp-2 mt-2">{job.description}</p>
    </div>

    <div className="mt-auto pt-4 border-t border-slate-100">
      {isCompanyView ? (
        <button className="w-full py-2 text-emerald-600 font-medium hover:bg-emerald-50 rounded-lg transition">
          View Applicants
        </button>
      ) : (
        <button className="block w-full text-center bg-slate-900 text-white py-2 rounded-lg hover:bg-emerald-600 transition">
          Apply Now
        </button>
      )}
    </div>
  </div>
);

/**
 * ===================================================================================
 * PAGES
 * ===================================================================================
 */

// --- Login Page ---
const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 bg-slate-50">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-100">
        <h2 className="text-2xl font-bold text-slate-800 mb-6 text-center">Login</h2>
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4 flex items-center gap-2"><XCircle size={16}/> {error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-2 rounded-lg border border-slate-300 outline-none focus:border-emerald-500" required />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-2 rounded-lg border border-slate-300 outline-none focus:border-emerald-500" required />
          <button disabled={loading} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-lg transition disabled:opacity-50">
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          Don't have an account? <Link to="/auth/register" className="text-emerald-500 font-medium">Register</Link>
        </p>
      </div>
    </div>
  );
};

// --- Register Page ---
const Register = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'applicant' });
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register(formData.name, formData.email, formData.password, formData.role);
      alert("Registration successful! Please login.");
      navigate('/auth/login');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 bg-slate-50">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-100">
        <h2 className="text-2xl font-bold text-slate-800 mb-6 text-center">Register</h2>
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder="Full Name / Company Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2 rounded-lg border border-slate-300" required />
          <input type="email" placeholder="Email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-2 rounded-lg border border-slate-300" required />
          <input type="password" placeholder="Password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-4 py-2 rounded-lg border border-slate-300" required />
          <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white">
            <option value="applicant">Job Seeker</option>
            <option value="company">Company (Employer)</option>
          </select>
          <button className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-lg transition">Register</button>
        </form>
      </div>
    </div>
  );
};

// --- Job List Page (Public/Protected) ---
const JobList = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await axiosClient.get('/jobs');
        setJobs(res.data);
      } catch (err) {
        console.error("Failed to fetch jobs", err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  if (loading) return <div className="p-10 text-center">Loading jobs...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Latest Job Openings</h2>
      {jobs.length === 0 ? (
        <p className="text-slate-500">No jobs available at the moment.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map(job => <JobCard key={job.ID} job={job} />)}
        </div>
      )}
    </div>
  );
};

// --- Create Job Page (Company Only) ---
const CreateJob = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ title: '', location: '', salary: '', type: 'Part-time', description: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/jobs', formData);
      navigate('/company/dashboard');
    } catch (err) {
      alert("Failed to create job");
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Post a New Job</h2>
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 space-y-4">
        <input type="text" placeholder="Job Title" className="w-full p-3 border rounded-lg" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
        <div className="grid grid-cols-2 gap-4">
          <input type="text" placeholder="Location" className="w-full p-3 border rounded-lg" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} required />
          <input type="text" placeholder="Salary (e.g. 500/Day)" className="w-full p-3 border rounded-lg" value={formData.salary} onChange={e => setFormData({...formData, salary: e.target.value})} required />
        </div>
        <select className="w-full p-3 border rounded-lg bg-white" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
          <option value="Part-time">Part-time</option>
          <option value="Full-time">Full-time</option>
          <option value="Contract">Contract</option>
        </select>
        <textarea placeholder="Job Description" rows={4} className="w-full p-3 border rounded-lg" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required />
        <button className="w-full bg-emerald-500 text-white py-3 rounded-lg font-medium hover:bg-emerald-600">Post Job</button>
      </form>
    </div>
  );
};

// --- Company Dashboard ---
const CompanyDashboard = () => {
  const [myJobs, setMyJobs] = useState<Job[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMyJobs = async () => {
      try {
        const res = await axiosClient.get('/jobs/my');
        setMyJobs(res.data);
      } catch (err) {
        console.error("Failed to fetch my jobs");
      }
    };
    fetchMyJobs();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Company Dashboard</h1>
        <button onClick={() => navigate('/company/create-job')} className="bg-emerald-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-600">
          <PlusCircle size={18}/> Post New Job
        </button>
      </div>
      
      <h3 className="text-lg font-bold text-slate-800 mb-4">Your Active Jobs</h3>
      {myJobs.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-xl border border-dashed border-slate-300">
          <p className="text-slate-500">You haven't posted any jobs yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {myJobs.map(job => <JobCard key={job.ID} job={job} isCompanyView />)}
        </div>
      )}
    </div>
  );
};

// --- Home Page ---
const Home = () => (
  <div className="flex flex-col min-h-screen">
    <div className="bg-slate-900 text-white py-20 px-4 text-center">
      <h1 className="text-4xl md:text-6xl font-bold mb-6">Find Your Perfect <span className="text-emerald-400">Part-Time</span> Job</h1>
      <p className="text-xl text-slate-300 mb-8">Connect with top companies and start earning today.</p>
      <div className="flex justify-center gap-4">
        <Link to="/jobs" className="bg-emerald-500 px-8 py-3 rounded-full font-medium hover:bg-emerald-600 transition">Find a Job</Link>
        <Link to="/auth/register" className="bg-white/10 px-8 py-3 rounded-full font-medium hover:bg-white/20 transition backdrop-blur-sm">Post a Job</Link>
      </div>
    </div>
    <div className="max-w-7xl mx-auto px-4 py-16 text-center">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Why choose us?</h2>
      <div className="grid md:grid-cols-3 gap-8 mt-8">
        <div className="p-6 bg-white shadow-sm rounded-xl"><Briefcase className="mx-auto text-emerald-500 mb-4"/><h3 className="font-bold">Easy to Apply</h3><p className="text-slate-500">One click application process</p></div>
        <div className="p-6 bg-white shadow-sm rounded-xl"><Users className="mx-auto text-blue-500 mb-4"/><h3 className="font-bold">Verified Companies</h3><p className="text-slate-500">Safe and trusted employers</p></div>
        <div className="p-6 bg-white shadow-sm rounded-xl"><DollarSign className="mx-auto text-yellow-500 mb-4"/><h3 className="font-bold">Fast Payment</h3><p className="text-slate-500">Transparent salary info</p></div>
      </div>
    </div>
  </div>
);

const ProtectedRoute = ({ allowedRoles }: { allowedRoles: string[] }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/auth/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
};

/**
 * ===================================================================================
 * APP ROUTES & MAIN
 * ===================================================================================
 */

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/auth/login" element={<Login />} />
    <Route path="/auth/register" element={<Register />} />
    <Route path="/jobs" element={<JobList />} />
    
    <Route element={<ProtectedRoute allowedRoles={['company', 'admin']} />}>
      <Route path="/company/dashboard" element={<CompanyDashboard />} />
      <Route path="/company/create-job" element={<CreateJob />} />
    </Route>
  </Routes>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-900">
        <Navbar />
        <div className="flex-grow"><AppRoutes /></div>
        <footer className="bg-slate-900 text-slate-400 py-8 text-center mt-auto"><p>&copy; 2025 PartTimeHub</p></footer>
      </div>
    </AuthProvider>
  </BrowserRouter>
);

export default App;