import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const files = [
  'src/Config.gs', 'src/Utils.gs', 'src/ReportParser.gs', 'src/GamificationService.gs', 'src/ChatMessageService.gs', 'src/CampaignService.gs', 'src/RecapService.gs', 'src/SheetRepository.gs', 'src/Main.gs',
  'src/TestRunner.gs', 'src/Test_Fixtures.gs', 'src/Test_ReportParser.gs', 'src/Test_Gamification.gs'
];
const context = vm.createContext({ console, Date, JSON, Math, Object, String, Number, RegExp, Array, Error });
for (const file of files) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
const result = context.runAllTests();
console.log(`Pure tests passed: ${result.passed}`);
