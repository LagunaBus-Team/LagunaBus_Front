const ROLES_EXACTOS = new Set(['application_admin', 'route_admin', 'user']);

export function tieneAccesoPorRol(usuario, requiereRol, excluirRol) {
  const rolesPermitidos = Array.isArray(requiereRol) ? requiereRol : [requiereRol];
  const rolesExcluidos = Array.isArray(excluirRol) ? excluirRol : [excluirRol];
  const rolesUsuario = usuario?.roles ?? [];

  if (rolesExcluidos.some((rol) => rol && rolesUsuario.includes(rol))) return false;

  return rolesPermitidos.some((rol) => (
    ROLES_EXACTOS.has(rol)
      ? rolesUsuario.includes(rol)
      : rol === usuario?.rol
  ));
}
