const fs = require('fs');
const path = require('path');
const util = require('util');

const readFile = util.promisify(fs.readFile);
const writeFile = util.promisify(fs.writeFile);

// Function to replace imports in a file
async function updateImports(filePath) {
  try {
    // Read the file content
    const content = await readFile(filePath, 'utf8');
    
    // Replace the import statement
    const updatedContent = content.replace(
      /import\s+\{\s*authOptions\s*\}\s+from\s+['"]@\/app\/api\/auth\/\[\.\.\.\w+\]\/route['"]/g,
      `import { authOptions } from '@/lib/auth'`
    );
    
    // Write back to the file if changes were made
    if (content !== updatedContent) {
      await writeFile(filePath, updatedContent, 'utf8');
      console.log(`Updated imports in: ${filePath}`);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`Error processing file ${filePath}:`, error);
    return false;
  }
}

// Function to recursively find and process all route.ts files
async function processDirectory(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  let updatedCount = 0;
  
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    
    if (entry.isDirectory()) {
      updatedCount += await processDirectory(fullPath);
    } else if (entry.isFile() && entry.name === 'route.ts') {
      const updated = await updateImports(fullPath);
      if (updated) updatedCount++;
    }
  }
  
  return updatedCount;
}

// Start processing from the API directory
async function main() {
  const apiDir = path.join(__dirname, 'src', 'app', 'api');
  console.log(`Starting to process files in ${apiDir}`);
  
  const updatedCount = await processDirectory(apiDir);
  console.log(`Updated ${updatedCount} files.`);
}

main().catch(console.error); 