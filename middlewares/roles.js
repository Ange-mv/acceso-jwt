function permitirRoles(...rolesPermitidos) {
  return function verificarRol(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        ok: false,
        mensaje: "Usuario no autenticado.",
      });
    }

    if (!rolesPermitidos.includes(req.user.role)) {
      return res.status(403).json({
        ok: false,
        mensaje:
          "No tienes permisos para acceder a este recurso.",
      });
    }

    next();
  };
}

module.exports = permitirRoles;