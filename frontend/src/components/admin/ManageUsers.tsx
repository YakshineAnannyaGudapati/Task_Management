import { useState, useEffect } from 'react';
import TopNavBar from '../layout/TopNavBar';
import { Link } from 'react-router-dom';
import type { UserRole } from '../../modules/users/usersSlice';
import api from '../../api';
import { toast } from '../../lib/toast';

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";

export default function ManageUsers() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    role: '' as UserRole
  });
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users?page=1&limit=20');
      setUsers(res.data?.data || []);
    } catch {
      console.error('Failed to fetch users');
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setCreateError(null);
    // frontend duplicate email check
    const exists = users.some(u => String(u.email || '').toLowerCase() === String(form.email || '').toLowerCase());
    if (exists) {
      setCreateError('Email already exists');
      setLoading(false);
      return;
    }
    try {
      const payload = {
        first_name: form.firstName,
        last_name: form.lastName,
        email: form.email,
        roles: form.role ? [form.role] : [],
      };
  await api.post('/users', payload);
  toast('User created successfully.');
  setForm({ firstName: '', lastName: '', email: '', role: '' as UserRole });
  fetchUsers();
    } catch {
      console.error('Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const resendInvite = async (userId: string) => {
    try {
      const u = users.find((x) => x.id === userId);
      if (u && u.status === 'active') {
        // show frontend message using toast
        toast('User already active.');
        return;
      }
      await api.post(`/users/${userId}/resend-signup`);
      toast('Invite resent.');
    } catch {
      console.error('Failed to resend invite');
      toast('Failed to resend invite');
    }
  };

  const deleteUser = async (userId: string | null) => {
    if (!userId) return;
    
    // Prevent deleting admin users
    const userToDelete = users.find(u => u.id === userId);
    if (userToDelete?.roles?.includes('admin')) {
      toast('Cannot delete admin users', { type: 'error' });
      setDeletingUserId(null);
      return;
    }

    try {
      await api.delete(`/users/${userId}`);
      toast('User deleted successfully', { type: 'success' });
      fetchUsers();
    } catch (err) {
      console.error('Failed to delete user', err);
      toast('Failed to delete user', { type: 'error' });
    } finally {
      setDeletingUserId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavBar />
      <div className="w-full py-6 px-8">
        {/* Breadcrumb */}
        <nav className="flex mb-6 text-sm text-gray-600" aria-label="Breadcrumb">
          <ol className="inline-flex items-center space-x-1">
            <li>
              <Link to="/dashboard" className="text-indigo-600 hover:text-indigo-800">
                Projects
              </Link>
            </li>
            <li><span className="mx-2 text-gray-400">/</span></li>
            <li className="text-gray-500">Manage Users</li>
          </ol>
        </nav>

        {/* Page Title */}
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-blue-600">Manage Users</h1>
          <p className="mt-2 text-sm text-gray-700">Create new users and manage existing ones</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Create User Form */}
          <Card className="w-full lg:w-1/3">
            <CardHeader>
              <CardTitle className="text-blue-600">Create New User</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input id="firstName" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input id="lastName" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                    {createError && <div className="text-sm text-red-600 mt-1">{createError}</div>}
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="role">Role</Label>
                    <Select onValueChange={(value) => setForm({ ...form, role: value as UserRole })} value={form.role}>
                      <SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="employee">Employee</SelectItem>
                        <SelectItem value="scrum_master">Scrum Master</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="mt-4">
                  <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                    {loading ? 'Creating...' : 'Create User'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Users List */}
          <Card className="flex-1 overflow-x-auto">
            <CardHeader>
              <CardTitle className="text-blue-600">Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50 text-blue-600">
                    <tr>
                      <th className="px-4 py-2 text-left">Name</th>
                      <th className="px-4 py-2 text-left">Email</th>
                      <th className="px-4 py-2 text-left">Role</th>
                      <th className="px-4 py-2 text-left">Status</th>
                      <th className="px-4 py-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-2">{u.first_name} {u.last_name}</td>
                        <td className="px-4 py-2">{u.email}</td>
                        <td className="px-4 py-2">{u.role}</td>
                        <td className="px-4 py-2">
                          <span className={`px-2 py-1 rounded-full text-xs ${u.status === 'active' ? 'bg-green-100 text-green-800' : u.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>
                            {(u.status || '').toString().toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">⋮</Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {u.status !== 'active' && (
                                <DropdownMenuItem onClick={() => resendInvite(u.id)}>
                                  Resend Invite
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem 
                                onClick={() => u.roles?.includes('admin') ? null : setDeletingUserId(u.id)} 
                                className={u.roles?.includes('admin') ? 'text-gray-400 cursor-not-allowed' : 'text-red-600'}
                                disabled={u.roles?.includes('admin')}
                              >
                                {u.roles?.includes('admin') ? 'Cannot delete admin' : 'Delete'}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Delete Confirmation */}
        <Dialog open={!!deletingUserId} onOpenChange={() => setDeletingUserId(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Delete User</DialogTitle></DialogHeader>
            <p>Are you sure you want to delete this user? This action cannot be undone.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeletingUserId(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => deleteUser(deletingUserId)}>Delete</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
