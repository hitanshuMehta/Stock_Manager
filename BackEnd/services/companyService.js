import Company from '../models/company.js';
import { validateSearchQuery } from '../utils/validators.js';

/**
 * Search companies by name, symbol, or ISIN
 */
export const searchCompanies = async (searchQuery) => {
  const validation = validateSearchQuery(searchQuery);
  if (!validation.valid) {
    throw { statusCode: 400, message: validation.error };
  }

  const regex = new RegExp(searchQuery, 'i');

  const companies = await Company.find({
    $or: [
      { fullName: regex },
      { shortName: regex },
      { symbol: regex },
      { ineIsin: regex }
    ]
  })
    .limit(50)
    .select('symbol shortName fullName ineIsin')
    .lean();

  // Deduplicate by symbol to avoid returning same company multiple times
  const uniqueCompanies = Array.from(
    new Map(companies.map(company => [company.symbol, company])).values()
  );

  return uniqueCompanies;
};

/**
 * Get company by symbol
 */
export const getCompanyBySymbol = async (symbol) => {
  const company = await Company.findOne({
    symbol: symbol.toUpperCase()
  });

  if (!company) {
    throw { statusCode: 404, message: 'Company not found' };
  }

  return company;
};

/**
 * Get all companies with pagination
 */
export const getAllCompanies = async (page = 1, limit = 50) => {
  const skip = (page - 1) * limit;

  const companies = await Company.find()
    .skip(skip)
    .limit(limit)
    .select('symbol shortName fullName ineIsin')
    .sort({ symbol: 1 })
    .lean();

  const total = await Company.countDocuments();

  return {
    companies,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

/**
 * Create company (admin only)
 */
export const createCompany = async (symbol, shortName, fullName, ineIsin) => {
  const existingCompany = await Company.findOne({
    $or: [{ symbol: symbol.toUpperCase() }, { ineIsin }]
  });

  if (existingCompany) {
    throw { statusCode: 409, message: 'Company already exists' };
  }

  const company = await Company.create({
    symbol: symbol.toUpperCase(),
    shortName: shortName.toUpperCase(),
    fullName,
    ineIsin
  });

  return company;
};

/**
 * Update company (admin only)
 */
export const updateCompany = async (companyId, updateData) => {
  const company = await Company.findByIdAndUpdate(
    companyId,
    updateData,
    { new: true, runValidators: true }
  );

  if (!company) {
    throw { statusCode: 404, message: 'Company not found' };
  }

  return company;
};

/**
 * Delete company (admin only)
 */
export const deleteCompany = async (companyId) => {
  const result = await Company.findByIdAndDelete(companyId);

  if (!result) {
    throw { statusCode: 404, message: 'Company not found' };
  }

  return { message: 'Company deleted successfully' };
};

/**
 * Bulk create companies from array
 */
export const bulkCreateCompanies = async (companyArray) => {
  if (!Array.isArray(companyArray) || companyArray.length === 0) {
    throw { statusCode: 400, message: 'Invalid company data' };
  }

  try {
    const formattedCompanies = companyArray.map(company => ({
      symbol: company.symbol?.toUpperCase() || company.SYMBOL?.toUpperCase(),
      shortName: company.shortName?.toUpperCase() || company.ShortName?.toUpperCase(),
      fullName: company.fullName || company.FullName,
      ineIsin: company.ineIsin || company.ISIN
    }));

    const result = await Company.insertMany(formattedCompanies, { ordered: false });
    return { message: `Created ${result.length} companies` };
  } catch (error) {
    if (error.code === 11000) {
      throw { statusCode: 409, message: 'Some companies already exist' };
    }
    throw error;
  }
};
