import { EmployeeConsumptionService } from "../application/consumption-service";
import { ApiEmployeeConsumptionRepository } from "./api-consumption-repository";

export const employeeConsumptionService = new EmployeeConsumptionService(new ApiEmployeeConsumptionRepository());
