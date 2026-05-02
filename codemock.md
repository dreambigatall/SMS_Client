import React, { useState, useEffect } from "react";
import { Routes, Route, useNavigate, Navigate, Link } from "react-router-dom";
import { 
   GraduationCap, 
   ShieldCheck, 
   Users, 
   Key, 
   Ticket, 
   UserCircle, 
   LayoutDashboard, 
   LogOut,
   Bell,
   Plus,
   Search,
   Filter,
   CheckCircle2,
   XCircle,
   Clock,
   Settings,
   Menu,
   UserPlus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { User, School, Role, Permission, InviteCode, Student } from "./types";
import { PERMISSIONS, BRAND_NAME } from "./constants";

// --- API Service Wrapper ---
const api = {
  async get(url: string, token?: string) {
    const res = await fetch(url, {
      headers: { Authorization: token ? `Bearer ${token}` : "" },
    });
    if (!res.ok) throw await res.json();
    return res.json();
  },
  async post(url: string, body: any, token?: string) {
    const res = await fetch(url, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "" 
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw await res.json();
    return res.json();
  },
  async patch(url: string, body: any, headers?: any) {
    const res = await fetch(url, {
      method: "PATCH",
      headers: { 
        "Content-Type": "application/json",
        ...headers 
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw await res.json();
    return res.json();
  }
};

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("accessToken"));
  const navigate = useNavigate();

  useEffect(() => {
    const storedToken = localStorage.getItem("accessToken");
    const storedUser = localStorage.getItem("user");
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const login = (userData: User, accessToken: string) => {
    setUser(userData);
    setToken(accessToken);
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("user", JSON.stringify(userData));
    navigate("/dashboard");
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-neutral-50 font-sans text-neutral-900">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/register-school" element={<SchoolRegistration />} />
        <Route path="/platform-admin" element={<PlatformAdmin />} />
        <Route path="/login" element={<LoginPage onLogin={login} />} />
        <Route path="/register-with-code" element={<RegisterWithCode />} />
        
        <Route path="/dashboard/*" element={
          user ? <DashboardLayout user={user} token={token!} onLogout={logout} /> : <Navigate to="/login" />
        } />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

// --- Shared Components ---

const Navbar = ({ user, onLogout }: { user?: User | null, onLogout?: () => void }) => (
  <nav className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md">
    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
      <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-neutral-900">
        <GraduationCap className="h-8 w-8 text-indigo-600" />
        {BRAND_NAME}
      </Link>
      <div className="flex items-center gap-4">
        {user ? (
          <div className="flex items-center gap-4">
            <span className="hidden text-sm font-medium text-neutral-600 md:inline-block">
              Welcome, {user.firstName}
            </span>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
            <Button variant="outline" onClick={onLogout} className="hidden md:flex gap-2">
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link to="/login">Login</Link>
            </Button>
            <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
              <Link to="/register-school">Get Started</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  </nav>
);

// --- Pages ---

const LandingPage = () => (
  <div className="flex flex-col">
    <Navbar />
    <main className="flex-1">
      <section className="relative overflow-hidden pt-20 pb-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-5xl font-extrabold tracking-tight text-neutral-900 sm:text-6xl lg:text-7xl"
            >
              Streamline Your <span className="text-indigo-600">School</span> Operations
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mx-auto mt-6 max-w-2xl text-lg text-neutral-600"
            >
              A modern, accessible, and secure platform for schools of all sizes. Manage roles, invite staff, and track student growth with ease.
            </motion.p>
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-10 flex items-center justify-center gap-4"
            >
              <Button size="lg" className="h-12 px-8 bg-indigo-600 hover:bg-indigo-700" asChild>
                <Link to="/register-school">Register Your School</Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12 px-8" asChild>
                <Link to="/register-with-code">Have an Invite Code?</Link>
              </Button>
            </motion.div>
          </div>
        </div>
      </section>
      
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
            {[
              { icon: ShieldCheck, title: "Role-Based Access", desc: "Granular permissions for principals, teachers, and staff." },
              { icon: Ticket, title: "Simple Onboarding", desc: "Invite staff and parents with secure, single-use codes." },
              { icon: Users, title: "Student Management", desc: "Track attendance, grades, and student profiles seamlessly." }
            ].map((feature, i) => (
              <Card key={i} className="border-none shadow-none">
                <CardHeader>
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                  <CardDescription className="text-base">{feature.desc}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </main>
  </div>
);

const LoginPage = ({ onLogin }: { onLogin: (u: User, t: string) => void }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/api/auth/login", { email, password });
      onLogin(res.user, res.accessToken);
      toast.success("Welcome back!");
    } catch (err: any) {
      toast.error(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <Card className="w-full max-w-md shadow-lg border-neutral-200">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <Key className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-bold">Sign in</CardTitle>
          <CardDescription>Enter your school email and password to access your dashboard</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="principal@school.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
            <div className="text-center text-sm text-neutral-500">
              Not registered? <Link to="/register-school" className="text-indigo-600 font-medium">Join as a school</Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

const SchoolRegistration = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    schoolName: "",
    schoolCode: "",
    contactEmail: "",
    ownerFirstName: "",
    ownerLastName: "",
    ownerPassword: ""
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/api/schools", formData);
      toast.success("School registered! Waiting for platform approval.");
      navigate("/login");
    } catch (err: any) {
      toast.error(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 py-12 px-4 shadow-sm">
      <Card className="mx-auto max-w-2xl border-neutral-200">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Register Your School</CardTitle>
          <CardDescription>Get started with EduFlow in minutes. Setup your school and principal account.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="schoolName">School Name</Label>
              <Input id="schoolName" value={formData.schoolName} onChange={e => setFormData({...formData, schoolName: e.target.value})} placeholder="Green Valley High School" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="schoolCode">School Code (Unique ID)</Label>
              <Input id="schoolCode" value={formData.schoolCode} onChange={e => setFormData({...formData, schoolCode: e.target.value})} placeholder="GVHS-101" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactEmail">Principal Email</Label>
              <Input id="contactEmail" type="email" value={formData.contactEmail} onChange={e => setFormData({...formData, contactEmail: e.target.value})} placeholder="principal@greenvalley.com" required />
            </div>
            <Separator className="md:col-span-2" />
            <div className="space-y-2">
              <Label htmlFor="firstName">Principal First Name</Label>
              <Input id="firstName" value={formData.ownerFirstName} onChange={e => setFormData({...formData, ownerFirstName: e.target.value})} placeholder="John" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Principal Last Name</Label>
              <Input id="lastName" value={formData.ownerLastName} onChange={e => setFormData({...formData, ownerLastName: e.target.value})} placeholder="Doe" required />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="password">Login Password</Label>
              <Input id="password" type="password" value={formData.ownerPassword} onChange={e => setFormData({...formData, ownerPassword: e.target.value})} required />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 h-12 text-lg" disabled={loading}>
              {loading ? "Processing..." : "Register School"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

const RegisterWithCode = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    inviteCode: "",
    email: "",
    password: "",
    firstName: "",
    lastName: ""
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/api/auth/register-with-code", formData);
      toast.success("Registration successful! Please wait for admin approval.");
      navigate("/login");
    } catch (err: any) {
      toast.error(err.message || "Invalid code or details");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 py-12 px-4">
      <Card className="mx-auto max-w-md shadow-lg border-neutral-200">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 font-bold">
            <Ticket className="h-6 w-6" />
          </div>
          <CardTitle>Join Your School</CardTitle>
          <CardDescription>Enter the invite code provided by your administrator.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inviteCode">Invite Code</Label>
              <Input id="inviteCode" value={formData.inviteCode} onChange={e => setFormData({...formData, inviteCode: e.target.value})} placeholder="ABC-123" required className="font-mono text-center text-lg uppercase tracking-widest" />
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input id="firstName" value={formData.firstName} onChange={e => setFormData({...formData, firstName: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" value={formData.lastName} onChange={e => setFormData({...formData, lastName: e.target.value})} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={loading}>
              {loading ? "Joining..." : "Complete Registration"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

// --- Dashboard Logic ---

const PlatformAdmin = () => {
  const [adminKey, setAdminKey] = useState("");
  const [schools, setSchools] = useState<School[]>([]);
  const [isAuthed, setIsAuthed] = useState(false);

  const fetchSchools = async () => {
    // In a real app, this would be a protected GET /api/schools
    // For demo, we might use a debug endpoint or just mock it
    try {
      const debugState = await api.get("/api/debug/state");
      setSchools(debugState.schools);
    } catch (e) {
      toast.error("Could not fetch schools");
    }
  };

  const handleAuth = () => {
    if (adminKey === "DEBUG_KEY") {
      setIsAuthed(true);
      fetchSchools();
    } else {
      toast.error("Invalid Admin Key");
    }
  };

  const approveSchool = async (id: string) => {
    try {
      await api.patch(`/api/schools/${id}/status`, { status: "ACTIVE" }, { "x-platform-admin-key": adminKey });
      toast.success("School Approved!");
      fetchSchools();
    } catch (e) {
      toast.error("Failed to approve");
    }
  };

  if (!isAuthed) {
    return (
      <div className="flex h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Platform Admin</CardTitle>
            <CardDescription>Enter the master platform key to manage schools.</CardDescription>
          </CardHeader>
          <CardContent>
            <Input type="password" placeholder="Enter Platform Key" value={adminKey} onChange={e => setAdminKey(e.target.value)} />
          </CardContent>
          <CardFooter>
            <Button onClick={handleAuth} className="w-full bg-indigo-600">Authenticate</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Platform Management</h1>
          <p className="text-neutral-500">Approve or suspend schools across the platform</p>
        </div>
        <Button onClick={fetchSchools} variant="outline">Refresh</Button>
      </header>
      
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>School Name</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Principal Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {schools.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center py-8">No schools registered yet</TableCell></TableRow>
            )}
            {schools.map(s => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>{s.schoolCode}</TableCell>
                <TableCell>{s.contactEmail}</TableCell>
                <TableCell>
                  <Badge variant={s.status === "ACTIVE" ? "default" : "secondary"}>{s.status}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  {s.status === "PENDING" && (
                    <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => approveSchool(s.id)}>Approve</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};

const DashboardLayout = ({ user, token, onLogout }: { user: User, token: string, onLogout: () => void }) => {
  const [stats, setStats] = useState({ teachers: 0, students: 0, pending: 0 });

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-50">
      {/* Sidebar */}
      <aside className="w-64 flex-col border-r bg-white hidden md:flex">
        <div className="flex h-16 items-center px-6 border-b">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold text-indigo-600">
            <GraduationCap className="h-8 w-8" /> EduFlow
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          <SidebarItem icon={LayoutDashboard} label="Overview" to="/dashboard" />
          
          {user.permissions.includes(PERMISSIONS.MANAGE_ROLES) && (
            <SidebarItem icon={ShieldCheck} label="Roles & Permissions" to="/dashboard/roles" />
          )}
          
          {user.permissions.includes(PERMISSIONS.GENERATE_INVITE_CODES) && (
            <SidebarItem icon={Ticket} label="Invite Codes" to="/dashboard/invites" />
          )}

          {user.permissions.includes(PERMISSIONS.APPROVE_USERS) && (
            <SidebarItem icon={UserPlus} label="Approvals" to="/dashboard/approvals" />
          )}

          {user.permissions.includes(PERMISSIONS.VIEW_STUDENTS) && (
            <SidebarItem icon={Users} label="Students" to="/dashboard/students" />
          )}

          <SidebarItem icon={Settings} label="Profile Settings" to="/dashboard/settings" />
        </nav>
        <div className="p-4 border-t">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-neutral-50">
            <UserCircle className="h-8 w-8 text-neutral-400" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-neutral-500 truncate capitalize">{user.profileType || 'Principal'}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={onLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="h-16 border-b bg-white flex items-center justify-between px-6 sticky top-0 z-10">
          <h2 className="font-semibold text-lg">
            <Routes>
              <Route path="/" element="Dashboard Overview" />
              <Route path="/roles" element="Roles & Permissions" />
              <Route path="/invites" element="Invite Management" />
              <Route path="/approvals" element="User Approvals" />
              <Route path="/students" element="Student Directory" />
              <Route path="/settings" element="Account Settings" />
            </Routes>
          </h2>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 h-2 w-2 bg-red-500 rounded-full border-2 border-white"></span>
            </Button>
            <Separator orientation="vertical" className="h-8" />
            <Button variant="ghost" className="md:hidden" onClick={onLogout} size="icon">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <div className="p-6">
          <Routes>
            <Route path="/" element={<OverviewTab user={user} token={token} />} />
            <Route path="/roles" element={<RolesTab token={token} />} />
            <Route path="/invites" element={<InvitesTab token={token} />} />
            <Route path="/approvals" element={<ApprovalsTab token={token} />} />
            <Route path="/students" element={<StudentsTab token={token} user={user} />} />
            <Route path="/settings" element={
              <Card><CardHeader><CardTitle>Settings</CardTitle></CardHeader><CardContent>Profile configuration coming soon.</CardContent></Card>
            } />
          </Routes>
        </div>
      </main>
    </div>
  );
};

const SidebarItem = ({ icon: Icon, label, to }: { icon: any, label: string, to: string }) => {
  const navigate = useNavigate();
  const isActive = window.location.pathname === to;
  return (
    <Button 
      variant={isActive ? "secondary" : "ghost"} 
      className={`w-full justify-start gap-3 h-10 px-3 ${isActive ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-50' : 'text-neutral-600'}`}
      onClick={() => navigate(to)}
    >
      <Icon className={`h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-neutral-400'}`} />
      {label}
    </Button>
  );
};

// --- Dashboard Tabs ---

const OverviewTab = ({ user, token }: { user: User, token: string }) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        {[
          { label: "Active Students", value: "0", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Staff Members", value: "1", icon: UserCircle, color: "text-indigo-600", bg: "bg-indigo-50" },
          { label: "Pending Approvals", value: "0", icon: Clock, color: "text-orange-600", bg: "bg-orange-50" },
          { label: "Quick Actions", value: "4", icon: Plus, color: "text-green-600", bg: "bg-green-50" }
        ].map((stat, i) => (
          <Card key={i} className="border-none shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-neutral-500">{stat.label}</p>
                  <p className="text-2xl font-bold mt-1">{stat.value}</p>
                </div>
                <div className={`${stat.bg} ${stat.color} p-3 rounded-xl`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-neutral-200">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest events from your school environment</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {[
                { type: "Role Created", user: "Principal", time: "2 hours ago", desc: "Added 'English Teacher' role" },
                { type: "New Member", user: "John Teacher", time: "5 hours ago", desc: "Teacher joined via invite" },
                { type: "Approval", user: "Principal", time: "1 day ago", desc: "Approved Sarah Parent profile" }
              ].map((activity, i) => (
                <div key={i} className="flex gap-4">
                  <div className="mt-1 h-2 w-2 rounded-full bg-indigo-500 shrink-0"></div>
                  <div>
                    <p className="text-sm font-medium">{activity.type}</p>
                    <p className="text-xs text-neutral-500">{activity.desc} • {activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-neutral-200">
          <CardHeader>
            <CardTitle>School Information</CardTitle>
            <CardDescription>General school profile details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-neutral-500 text-xs uppercase tracking-wider">Role</Label>
              <p className="font-medium capitalize">{user.permissions.includes(PERMISSIONS.MANAGE_ROLES) ? 'Principal (Super Admin)' : user.profileType}</p>
            </div>
            <div>
              <Label className="text-neutral-500 text-xs uppercase tracking-wider">Current Permissions</Label>
              <div className="flex flex-wrap gap-1 mt-2">
                {user.permissions.map(p => <Badge key={p} variant="secondary" className="text-[10px]">{p}</Badge>)}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const RolesTab = ({ token }: { token: string }) => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [newRole, setNewRole] = useState({ name: "", description: "", permissionIds: [] as string[] });

  const fetchRoles = async () => {
    try {
      const [r, p] = await Promise.all([
        api.get("/api/roles", token),
        api.get("/api/permissions", token)
      ]);
      setRoles(r);
      setPermissions(p);
    } catch (e) {
      toast.error("Failed to load roles");
    }
  };

  useEffect(() => { fetchRoles(); }, []);

  const handleCreateRole = async () => {
    if (!newRole.name || newRole.permissionIds.length === 0) {
      toast.error("Role name and at least one permission required");
      return;
    }
    try {
      await api.post("/api/roles", newRole, token);
      toast.success("Role created successfully");
      setNewRole({ name: "", description: "", permissionIds: [] });
      fetchRoles();
    } catch (e) {
      toast.error("Failed to create role");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Manage Roles</h2>
          <p className="text-neutral-500 text-sm">Define what your staff and parents can do.</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600"><Plus className="h-4 w-4 mr-2" /> Add New Role</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Role</DialogTitle>
              <DialogDescription>Set a name and select permissions for this school role.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Role Name</Label>
                <Input value={newRole.name} onChange={e => setNewRole({...newRole, name: e.target.value})} placeholder="e.g. Science Teacher" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={newRole.description} onChange={e => setNewRole({...newRole, description: e.target.value})} placeholder="Can manage science curriculum..." />
              </div>
              <Separator />
              <div className="space-y-3">
                <Label>Select Permissions</Label>
                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-2">
                  {permissions.map(p => (
                    <div key={p.id} className="flex items-center space-x-2">
                      <Checkbox 
                        id={p.id} 
                        onCheckedChange={(checked) => {
                          const ids = checked 
                            ? [...newRole.permissionIds, p.id]
                            : newRole.permissionIds.filter(id => id !== p.id);
                          setNewRole({...newRole, permissionIds: ids});
                        }} 
                      />
                      <label htmlFor={p.id} className="text-sm font-medium leading-none cursor-pointer">
                        {p.name.replace(/_/g, ' ')}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleCreateRole} className="w-full bg-indigo-600">Create Role</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {roles.map(role => (
          <Card key={role.id}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg">{role.name}</CardTitle>
                <Badge variant="outline"><ShieldCheck className="h-3 w-3 mr-1" /> Active</Badge>
              </div>
              <CardDescription>{role.description}</CardDescription>
            </CardHeader>
            <CardFooter className="pt-2">
              <Button variant="ghost" size="sm" className="w-full text-indigo-600">View Detail</Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};

const InvitesTab = ({ token }: { token: string }) => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [invites, setInvites] = useState<InviteCode[]>([]);
  const [newInvite, setNewInvite] = useState({ 
    roleId: "", 
    profileType: "STAFF" as any, 
    maxUses: 1 
  });

  const fetchData = async () => {
    try {
      const state = await api.get("/api/debug/state");
      setInvites(state.inviteCodes.filter((i: any) => i.schoolId === state.users[0].schoolId)); // simplified for demo
      const r = await api.get("/api/roles", token);
      setRoles(r);
    } catch (e) {}
  };

  useEffect(() => { fetchData(); }, []);

  const generateInvite = async () => {
    if (!newInvite.roleId) {
      toast.error("Please select a role");
      return;
    }
    try {
      await api.post("/api/invite-codes/generate", newInvite, token);
      toast.success("Invite code generated!");
      fetchData();
    } catch (e) {
      toast.error("Failed to generate code");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Invite Management</h2>
          <p className="text-neutral-500 text-sm">Create secure access codes for your team.</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600"><Plus className="h-4 w-4 mr-2" /> Generate New Code</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Generate Invite Code</DialogTitle>
              <DialogDescription>Define who this code is for and how many times it can be used.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Target Role</Label>
                <Select onValueChange={v => setNewInvite({...newInvite, roleId: v})}>
                  <SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger>
                  <SelectContent>
                    {roles.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Profile Type</Label>
                <Select defaultValue="STAFF" onValueChange={v => setNewInvite({...newInvite, profileType: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="STAFF">Staff Member</SelectItem>
                    <SelectItem value="PARENT">Parent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Max Uses</Label>
                <Input type="number" min="1" value={newInvite.maxUses} onChange={e => setNewInvite({...newInvite, maxUses: parseInt(e.target.value)})} />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={generateInvite} className="w-full bg-indigo-600">Generate Code</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invites.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-4">No codes generated yet</TableCell></TableRow>}
            {invites.map(invite => (
              <TableRow key={invite.id}>
                <TableCell><code className="bg-neutral-100 px-2 py-1 rounded font-bold">{invite.code}</code></TableCell>
                <TableCell><Badge variant="secondary">{invite.profileType}</Badge></TableCell>
                <TableCell>
                   <div className="flex items-center gap-2">
                      <div className="w-20 bg-neutral-200 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-indigo-600 h-full" style={{ width: `${(invite.usesCount / invite.maxUses) * 100}%` }}></div>
                      </div>
                      <span className="text-xs text-neutral-500">{invite.usesCount}/{invite.maxUses}</span>
                   </div>
                </TableCell>
                <TableCell className="text-sm font-medium">{roles.find(r => r.id === invite.roleId)?.name || 'Loading...'}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm">Deactivate</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};

const ApprovalsTab = ({ token }: { token: string }) => {
  const [pending, setPending] = useState<User[]>([]);

  const fetchPending = async () => {
    try {
      const res = await api.get("/api/users/pending", token);
      setPending(res);
    } catch (e) {}
  };

  useEffect(() => { fetchPending(); }, []);

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/api/users/${id}`, { status: "ACTIVE" }, { Authorization: `Bearer ${token}` });
      toast.success("User Approved!");
      fetchPending();
    } catch (e) {
      toast.error("Approval failed");
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-bold">Pending Approvals</h2>
        <p className="text-neutral-500 text-sm">Review and grant access to new registrations.</p>
      </header>

      <div className="grid grid-cols-1 gap-4">
        {pending.length === 0 && (
          <Card className="p-8 text-center bg-white border-dashed border-2">
            <CheckCircle2 className="mx-auto h-12 w-12 text-neutral-200 mb-4" />
            <p className="text-neutral-500">All caught up! No pending approvals.</p>
          </Card>
        )}
        {pending.map(u => (
          <Card key={u.id}>
            <CardContent className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold uppercase">
                  {u.firstName[0]}{u.lastName[0]}
                </div>
                <div>
                  <h4 className="font-semibold text-lg">{u.firstName} {u.lastName}</h4>
                  <p className="text-sm text-neutral-500">{u.email} • {u.profileType || 'Principal'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">Reject</Button>
                <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleApprove(u.id)}>Approve User</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

const StudentsTab = ({ token, user }: { token: string, user: User }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [newStudent, setNewStudent] = useState({ 
    firstName: "", 
    lastName: "", 
    admissionNumber: "", 
    dateOfBirth: "", 
    gender: "Male" as any, 
    enrollmentDate: new Date().toISOString().split('T')[0]
  });

  const fetchStudents = async () => {
    try {
      const res = await api.get("/api/students", token);
      setStudents(res);
    } catch (e) {}
  };

  useEffect(() => { fetchStudents(); }, []);

  const canCreate = user.permissions.includes(PERMISSIONS.CREATE_STUDENT);

  const handleAddStudent = async () => {
    try {
      await api.post("/api/students", newStudent, token);
      toast.success("Student added successfully");
      setNewStudent({ firstName: "", lastName: "", admissionNumber: "", dateOfBirth: "", gender: "Male", enrollmentDate: new Date().toISOString().split('T')[0] });
      fetchStudents();
    } catch (e) {
      toast.error("Failed to add student");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Student Directory</h2>
          <p className="text-neutral-500 text-sm">Access and manage all student records.</p>
        </div>
        {canCreate && (
          <Dialog>
            <DialogTrigger asChild>
              <Button className="bg-indigo-600"><Plus className="h-4 w-4 mr-2" /> New Enrollment</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Enroll New Student</DialogTitle>
                <DialogDescription>Fill in the details to add a student to the school database.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4 py-4">
                <div className="space-y-2">
                  <Label>First Name</Label>
                  <Input value={newStudent.firstName} onChange={e => setNewStudent({...newStudent, firstName: e.target.value})} placeholder="Anna" />
                </div>
                <div className="space-y-2">
                  <Label>Last Name</Label>
                  <Input value={newStudent.lastName} onChange={e => setNewStudent({...newStudent, lastName: e.target.value})} placeholder="Doe" />
                </div>
                <div className="space-y-2">
                  <Label>Admission No.</Label>
                  <Input value={newStudent.admissionNumber} onChange={e => setNewStudent({...newStudent, admissionNumber: e.target.value})} placeholder="STU-2026-001" />
                </div>
                <div className="space-y-2">
                  <Label>Gender</Label>
                  <Select defaultValue="Male" onValueChange={v => setNewStudent({...newStudent, gender: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                   <Label>Date of Birth</Label>
                   <Input type="date" value={newStudent.dateOfBirth} onChange={e => setNewStudent({...newStudent, dateOfBirth: e.target.value})} />
                </div>
                <div className="space-y-2">
                   <Label>Enrollment Date</Label>
                   <Input type="date" value={newStudent.enrollmentDate} onChange={e => setNewStudent({...newStudent, enrollmentDate: e.target.value})} />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAddStudent} className="w-full bg-indigo-600">Register Student</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <div className="p-4 border-b bg-neutral-50 flex items-center justify-between">
           <div className="relative w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
              <Input placeholder="Search by name or admission number..." className="pl-10" />
           </div>
           <Button variant="outline" size="sm"><Filter className="h-4 w-4 mr-2" /> Filter</Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Admission No</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Gender</TableHead>
              <TableHead>Birth Date</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-8 text-neutral-400">No student records found.</TableCell></TableRow>}
            {students.map(s => (
              <TableRow key={s.id}>
                <TableCell className="font-mono text-xs">{s.admissionNumber}</TableCell>
                <TableCell className="font-medium">{s.firstName} {s.lastName}</TableCell>
                <TableCell>{s.gender}</TableCell>
                <TableCell>{s.dateOfBirth}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm">Details</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
  };