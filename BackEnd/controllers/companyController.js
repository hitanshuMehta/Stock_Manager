import * as companyService from '../services/companyService.js';

/**
 * Search companies
 */
export const searchCompanies = async (req, res, next) => {
  try {
    const { q } = req.query;

    const companies = await companyService.searchCompanies(q);

    res.json(companies);
  } catch (error) {
    next(error);
  }
};

/**
 * Get company by symbol
 */
export const getCompanyBySymbol = async (req, res, next) => {
  try {
    const { symbol } = req.params;

    const company = await companyService.getCompanyBySymbol(symbol);

    res.json(company);
  } catch (error) {
    next(error);
  }
};

/**
 * Get all companies with pagination
 */
export const getAllCompanies = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    const result = await companyService.getAllCompanies(page, limit);

    res.json(result);
  } catch (error) {
    next(error);
  }
};
