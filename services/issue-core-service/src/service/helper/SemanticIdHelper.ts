import { DynamoKeys } from "../../contracts/dynamoKeys";
import { IIssueRepository } from "../../repository/interfaces/IIssueRepository";

export class SemanticIdHelper {
  constructor(private readonly issueRepo: IIssueRepository) {}

  async generate(districtCode: string, officeCode: string, deptCode: string): Promise<string> {
    const year = new Date().getFullYear();
    const cleanDist = districtCode.toUpperCase().slice(0, 4);
    const cleanOffice = officeCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    const cleanDept = deptCode.toUpperCase().slice(0, 2);

    const counterPk = DynamoKeys.counterPk(cleanDist, cleanOffice, cleanDept, year);
    const seq = await this.issueRepo.incrementSemanticSequence(counterPk);
    return `${cleanDist}-${cleanOffice}-${cleanDept}-${year}-${String(seq).padStart(4, "0")}`;
  }
}
