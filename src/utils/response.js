export const sendResponse = (
  res,
  { status = "success", statusCode = 200, errors = [], data = null }
) => {
  return res.status(statusCode).json({
    status,
    statusCode,
    errors,
    data,
  });
};
