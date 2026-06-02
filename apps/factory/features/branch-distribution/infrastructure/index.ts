import { BranchRequestDispatchService } from "../application/branch-distribution-service";
import { ApiBranchDistributionRepository } from "./api-branch-distribution-repository";

export const branchRequestDispatchService = new BranchRequestDispatchService(new ApiBranchDistributionRepository());
