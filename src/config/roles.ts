/**
 * Roles & Permissions Mappings
 * Sistem scalabil și granular de Control al Accesului bazat pe Roluri (RBAC).
 */

export enum Permission {
  // Produse
  CREATE_PRODUCT = 'product:create',
  UPDATE_PRODUCT = 'product:update',
  DELETE_PRODUCT = 'product:delete',

  // Categorii
  CREATE_CATEGORY = 'category:create',
  UPDATE_CATEGORY = 'category:update',
  DELETE_CATEGORY = 'category:delete',

  // Comenzi & Dashboard
  UPDATE_ORDER_STATUS = 'order:update_status',
  VIEW_ADMIN_DASHBOARD = 'admin:view_dashboard',

  // Utilizatori / Permisiuni
  MANAGE_USERS = 'users:manage',
}

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  CUSTOMER: [],
  
  EDITOR: [
    Permission.CREATE_PRODUCT,
    Permission.UPDATE_PRODUCT,
    Permission.CREATE_CATEGORY,
    Permission.UPDATE_CATEGORY,
    Permission.UPDATE_ORDER_STATUS,
    Permission.VIEW_ADMIN_DASHBOARD,
  ],
  
  ADMIN: [
    Permission.CREATE_PRODUCT,
    Permission.UPDATE_PRODUCT,
    Permission.DELETE_PRODUCT,
    Permission.CREATE_CATEGORY,
    Permission.UPDATE_CATEGORY,
    Permission.DELETE_CATEGORY,
    Permission.UPDATE_ORDER_STATUS,
    Permission.VIEW_ADMIN_DASHBOARD,
    Permission.MANAGE_USERS,
  ],
};
