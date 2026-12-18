import { Router } from "express";
import { getMySpots, getSavedSpots } from "../controllers/collectionController.js";

const router = Router();

router.get("/", getMySpots);
router.get("/saved", getSavedSpots);

export default router;