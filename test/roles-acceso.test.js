import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tieneAccesoPorRol } from '../src/utils/rolesAcceso.js';

test('el rol exacto distingue SuperAdmin de administrador de rutas', () => {
  const superAdmin = {
    rol: 'admin',
    roles: ['user', 'application_admin'],
  };

  assert.equal(tieneAccesoPorRol(superAdmin, 'application_admin'), true);
  assert.equal(tieneAccesoPorRol(superAdmin, 'route_admin'), false);
});

test('la exclusión de application_admin prevalece aunque también tenga route_admin', () => {
  const usuarioConRolesMixtos = {
    rol: 'admin',
    roles: ['application_admin', 'route_admin'],
  };

  assert.equal(
    tieneAccesoPorRol(usuarioConRolesMixtos, 'route_admin', 'application_admin'),
    false,
  );
});

test('route_admin no cumple el requisito exacto de application_admin', () => {
  const routeAdmin = { rol: 'admin', roles: ['user', 'route_admin'] };

  assert.equal(tieneAccesoPorRol(routeAdmin, 'route_admin'), true);
  assert.equal(tieneAccesoPorRol(routeAdmin, 'application_admin'), false);
});
