const { HttpError } = require("../utils/httpError");

// validate({ body, query, params }) -> parsed values on req.valid.
const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const part of ["params", "query", "body"]) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
      throw new HttpError(400, details[0] ? `${details[0].field || part}: ${details[0].message}` : "Invalid request", details);
    }
    req.valid[part] = result.data;
  }
  next();
};

module.exports = { validate };
