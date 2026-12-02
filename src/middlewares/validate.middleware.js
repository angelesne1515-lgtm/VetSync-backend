const formatIssues = (error) =>
  error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));

const validate = (source, target, message) => (schema) => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});

  if (!result.success) {
    return res.status(400).json({
      ok: false,
      message,
      errors: formatIssues(result.error),
    });
  }

  req[target] = result.data;
  next();
};

export const validateBody = validate('body', 'body', 'Datos de entrada inválidos');
export const validateParams = validate('params', 'params', 'Parámetros de ruta inválidos');
// En Express 5 req.query es de solo lectura; el resultado queda en req.validatedQuery.
export const validateQuery = validate('query', 'validatedQuery', 'Parámetros de consulta inválidos');
