// Permission Keys
export enum LeavePermissionKeys {
    SWITCH_ORGANIZATIONS = 'switch_organizations',
    MANAGE_USERS = 'manage_users',

    LEAVE_REQUEST = 'leave_request',
    LEAVE_APPROVAL = 'leave_approval',
    LEAVE_CONFIGS = 'leave_configs'
}

// Role Keys
export enum RoleKeys {
    SUPER_ADMIN = 'Super Admin',
    ADMIN = 'Admin',
    MANAGER = 'Manager',
    STAFF = 'Staff',
    VIEWER = 'Viewer',
    CUSTOMER = 'Customer'
}

// Role Codes
export enum RoleCodes {
    SUPER_ADMIN = 'SUPER_ADMIN',
    ADMIN = 'ADMIN',
    MANAGER = 'MANAGER',
    STAFF = 'STAFF',
    VIEWER = 'VIEWER',
    CUSTOMER = 'CUSTOMER'
}

// Permissions Object
export const permissions = {
    SWITCH_ORGANIZATIONS: {
        id: 'cmboy34mj000007k09o5hau8p',
        name: LeavePermissionKeys.SWITCH_ORGANIZATIONS,
        description: 'Allows switching between organizations'
    },
    MANAGE_USERS: {
        id: 'cmboy3ecn000107k0cbql2uzw',
        name: LeavePermissionKeys.MANAGE_USERS,
        description: 'Allows managing user accounts'
    },
    LEAVE_REQUEST: {
        id: 'cmboy3ho1000207k02x8827q7',
        name: LeavePermissionKeys.LEAVE_REQUEST,
        description: 'Allows submitting leave requests'
    },
    LEAVE_APPROVAL: {
        id: 'cmboy3leo000307k024sefb5t',
        name: LeavePermissionKeys.LEAVE_APPROVAL,
        description: 'Allows approving or rejecting leave requests'
    },
    LEAVE_CONFIGS: {
        id: 'cmboy3oxe000407k0a7wv6xo5',
        name: LeavePermissionKeys.LEAVE_CONFIGS,
        description: 'Allows configuring leave policies and settings'
    }
} as const;

// Roles with Permissions
export const standardRoles = {
    SUPER_ADMIN: {
        id: 'cmboy3wbr000507k0griygdsa',
        name: RoleKeys.SUPER_ADMIN,
        code: RoleCodes.SUPER_ADMIN,
        description: 'System-wide administrator with full access',
        isSystemRole: true,
        permissions: [
            permissions.SWITCH_ORGANIZATIONS,
            permissions.MANAGE_USERS,
            permissions.LEAVE_REQUEST,
            permissions.LEAVE_APPROVAL,
            permissions.LEAVE_CONFIGS
        ]
    },
    ADMIN: {
        id: 'cmboy4f39000707k045ithbpo',
        name: RoleKeys.ADMIN,
        code: RoleCodes.ADMIN,
        description: 'Organization-level admin with management access',
        isSystemRole: true,
        permissions: [
            permissions.MANAGE_USERS,
            permissions.LEAVE_REQUEST,
            permissions.LEAVE_APPROVAL,
            permissions.LEAVE_CONFIGS
        ]
    },
    MANAGER: {
        id: 'cmboy4l0b000807k0cfbs7fbm',
        name: RoleKeys.MANAGER,
        code: RoleCodes.MANAGER,
        description: 'Manager who approves requests and manages team',
        isSystemRole: true,
        permissions: [permissions.LEAVE_REQUEST, permissions.LEAVE_APPROVAL]
    },
    STAFF: {
        id: 'cmboy4tkd000907k00jes1bye',
        name: RoleKeys.STAFF,
        code: RoleCodes.STAFF,
        description: 'Staff member with basic operational access',
        isSystemRole: true,
        permissions: [permissions.LEAVE_REQUEST]
    },
    VIEWER: {
        id: 'cmboy5abc001007k0viewer01',
        name: RoleKeys.VIEWER,
        code: RoleCodes.VIEWER,
        description: 'Read-only access to view data',
        isSystemRole: true,
        permissions: []
    },
    CUSTOMER: {
        id: 'cmboy5xyz001107k0customer',
        name: RoleKeys.CUSTOMER,
        code: RoleCodes.CUSTOMER,
        description: 'Customer with limited self-service access',
        isSystemRole: true,
        permissions: []
    }
};

// Flat permission names
export const availableLeavePermissions = Object.values(permissions).map(p => p.name);
