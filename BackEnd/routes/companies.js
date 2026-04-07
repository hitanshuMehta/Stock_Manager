import express from 'express';
import * as companyController from '../controllers/companyController.js';

const router = express.Router();

router.get('/search', companyController.searchCompanies);
router.get('/symbol/:symbol', companyController.getCompanyBySymbol);
router.get('/all', companyController.getAllCompanies);

export default router;
