// ===================== ROUTE NOT FOUND =====================
export function notFound(req, res) {
  res.status(404).json({ message: "Route not found" });
}

// ===================== ERROR HANDLER =====================
export function errorHandler(err, req, res, next) {
  if (err.code === 11000)
    return res.status(409).json({ message: "This record already exists" });

  if (err.name === "ValidationError" || err.name === "CastError")
    return res.status(400).json({ message: err.message });

  if (err.code === "LIMIT_FILE_SIZE")
    return res.status(400).json({ message: "File must be 10 MB or smaller" });

  console.error(err);
  res.status(err.status || 500).json({ message: "Something went wrong" });
}