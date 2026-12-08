import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AdminUser, Permission, Role } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-users',
  imports: [DatePipe, FormsModule],
  templateUrl: './users.component.html',
})
export class AdminUsersComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly users = signal<AdminUser[]>([]);
  protected readonly roles = signal<Role[]>([]);
  protected readonly permissions = signal<Permission[]>([]);
  protected readonly saving = signal(false);
  protected readonly showUserForm = signal(false);
  protected readonly showRoleForm = signal(false);
  protected readonly userId = signal<number | null>(null);
  protected readonly roleId = signal<number | null>(null);
  protected readonly rolePermissions = signal<string[]>([]);

  protected userModel = { fullName: '', mobile: '', email: '', roleId: 0, password: '', isActive: true };
  protected roleModel = { name: '', description: '' };

  protected readonly groups = signal<{ module: string; permissions: Permission[]; keys: string[] }[]>([]);

  ngOnInit(): void {
    this.load();
    this.api.permissions().subscribe({
      next: (permissions) => {
        this.permissions.set(permissions);
        this.groups.set(this.groupPermissions(permissions));
      },
      error: () => undefined,
    });
  }

  protected permissionGroups() {
    return this.groups();
  }

  private groupPermissions(permissions: Permission[]) {
    const map = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const list = map.get(permission.module) ?? [];
      list.push(permission);
      map.set(permission.module, list);
    }
    return Array.from(map.entries()).map(([module, list]) => ({
      module,
      permissions: list,
      keys: list.map((item) => item.key),
    }));
  }

  private load(): void {
    this.api.adminUsers().subscribe({ next: (users) => this.users.set(users), error: () => undefined });
    this.api.roles().subscribe({ next: (roles) => this.roles.set(roles), error: () => undefined });
  }

  protected startUser(): void {
    this.userId.set(null);
    this.userModel = { fullName: '', mobile: '', email: '', roleId: 0, password: '', isActive: true };
    this.showUserForm.set(true);
  }

  protected editUser(user: AdminUser): void {
    this.userId.set(user.id);
    this.userModel = {
      fullName: user.fullName,
      mobile: user.mobile,
      email: user.email ?? '',
      roleId: user.roleId,
      password: '',
      isActive: user.isActive,
    };
    this.showUserForm.set(true);
  }

  protected saveUser(event: Event): void {
    event.preventDefault();
    if (!this.userModel.fullName.trim() || !this.userModel.roleId) {
      this.toast.error('Enter a name and choose a role.');
      return;
    }

    this.saving.set(true);
    const id = this.userId();
    const payload = {
      fullName: this.userModel.fullName.trim(),
      mobile: this.userModel.mobile.trim(),
      email: this.userModel.email.trim() || null,
      password: this.userModel.password || null,
      roleId: this.userModel.roleId,
      isActive: this.userModel.isActive,
    };

    const request = (id ? this.api.updateUser(id, payload) : this.api.createUser(payload)) as any;
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showUserForm.set(false);
        this.toast.success(id ? 'Staff member updated' : 'Staff member created');
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected startRole(): void {
    this.roleId.set(null);
    this.roleModel = { name: '', description: '' };
    this.rolePermissions.set([]);
    this.showRoleForm.set(true);
  }

  protected editRole(role: Role): void {
    this.roleId.set(role.id);
    this.roleModel = { name: role.name, description: role.description ?? '' };
    this.rolePermissions.set([...role.permissions]);
    this.showRoleForm.set(true);
  }

  protected hasPermission(key: string): boolean {
    return this.rolePermissions().includes(key);
  }

  protected togglePermission(key: string, checked: boolean): void {
    this.rolePermissions.update((list) => (checked ? [...new Set([...list, key])] : list.filter((item) => item !== key)));
  }

  protected saveRole(event: Event): void {
    event.preventDefault();
    if (!this.roleModel.name.trim()) {
      this.toast.error('Role name is required.');
      return;
    }

    this.saving.set(true);
    const payload = {
      name: this.roleModel.name.trim(),
      description: this.roleModel.description || null,
      permissions: this.rolePermissions(),
    };

    const id = this.roleId();
    const request = (id ? this.api.updateRole(id, payload) : this.api.createRole(payload)) as any;

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showRoleForm.set(false);
        this.toast.success(id ? 'Role updated' : 'Role created');
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }
}
