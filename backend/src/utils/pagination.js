function getPagination(query) {
  const page = Math.max(parseInt(query.page || '1', 10), 1);
  const limitRaw = parseInt(query.limit || '10', 10);
  const limit = Math.min(Math.max(limitRaw, 1), 100);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function getMeta(total, page, limit) {
  const pages = Math.ceil(total / limit) || 1;
  return { total, page, limit, pages };
}

module.exports = { getPagination, getMeta };
