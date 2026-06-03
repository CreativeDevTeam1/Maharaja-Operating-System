import { GeneralManagerService } from "../application/general-manager-service";
import { ApiGeneralManagerRepository } from "./api-general-manager-repository";

export const generalManagerService = new GeneralManagerService(new ApiGeneralManagerRepository());
