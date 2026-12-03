const formatIssues = (error) =>
  error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));

const validate = (source, message) => (schema) => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});

  if (!result.success) {
    return res.status(400).json({
      ok: false,
      message,
      errors: formatIssues(result.error),
    });
  }

  req[source] = result.data;
  next();
};

export const validateBody = validate('body', 'Datos de entrada inválidos');
export const validateParams = validate('params', 'Parámetros de ruta inválidos');
