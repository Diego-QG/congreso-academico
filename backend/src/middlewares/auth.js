import jwt from 'jsonwebtoken';

export function autenticar(req, res, next) {
  const authorization = req.get('authorization');

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      code: 'UNAUTHENTICATED',
      error: 'Debe iniciar sesión.'
    });
  }

  if (!process.env.JWT_SECRET) {
    return next(new Error('Falta configurar JWT_SECRET en .env.'));
  }

  const token = authorization.slice('Bearer '.length).trim();

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (typeof payload !== 'object' || !payload.sub) {
      return res.status(401).json({
        code: 'INVALID_TOKEN',
        error: 'El token no es válido.'
      });
    }

    req.usuarioId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({
      code: 'INVALID_TOKEN',
      error: 'El token no es válido o venció.'
    });
  }
}