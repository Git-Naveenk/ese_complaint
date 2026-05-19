const { GoogleGenerativeAI } = require('@google/generative-ai');

function getGeminiModel() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const preferredModels = [
    process.env.GEMINI_MODEL,
    'gemini-1.5-flash-latest',
    'gemini-1.5-flash',
    'gemini-1.5-pro-latest',
  ].filter(Boolean);
  const lastPreferredModel = preferredModels.at(-1);

  for (const modelName of preferredModels) {
    try {
      return genAI.getGenerativeModel({ model: modelName });
    } catch (error) {
      if (modelName === lastPreferredModel) {
        throw error;
      }
    }
  }

  throw new Error('No valid Gemini model could be initialized');
}

async function analyzeComplaint(complaint) {
  const model = getGeminiModel();

  const prompt = `
You are an AI complaint analyst. Analyze the following complaint and provide:
1. Priority level (Low, Medium, High, or Critical)
2. Recommended department
3. A brief summary (1-2 sentences)
4. An automated response message

Complaint Category: ${complaint.category}
Complaint Title: ${complaint.title}
Complaint Description: ${complaint.description}
Location: ${complaint.location}

Provide your response in the following JSON format:
{
  "priority": "Low|Medium|High|Critical",
  "department": "Department Name",
  "summary": "Brief summary of the complaint",
  "autoResponse": "Automated response message"
}

Base your analysis on standard municipal complaint handling guidelines. For Water Supply issues, suggest Water Department. For Electricity, suggest Electricity Department. For Roads, suggest Public Works. For Sanitation, suggest Sanitation Department. For Traffic, suggest Traffic Control. For Safety/Crime, suggest Police Department. For Healthcare, suggest Health Department.

For priority: Critical = Safety hazard or urgent public health issue, High = Serious inconvenience, Medium = Moderate issue, Low = Minor or informational.
`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    if (!text) {
      throw new Error('Gemini returned empty response');
    }

    // Extract JSON from the response
    const jsonMatch = /\{[\s\S]*\}/.exec(text);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from response');
    }

    const analysis = JSON.parse(jsonMatch[0]);

    return {
      priority: analysis.priority || 'Medium',
      department: analysis.department || 'General Services',
      summary: analysis.summary || complaint.description.substring(0, 100),
      autoResponse: analysis.autoResponse || `Thank you for filing a complaint. We have received your report and will address it soon.`,
    };
  } catch (error) {
    console.error('AI Analysis Error:', error);

    // Fallback analysis if AI fails
    return {
      priority: complaint.description.length > 200 ? 'High' : 'Medium',
      department: getDepartmentFromCategory(complaint.category),
      summary: complaint.description.substring(0, 100),
      autoResponse: `Thank you for your complaint. We have registered it and will review it shortly.`,
    };
  }
}

function getDepartmentFromCategory(category) {
  const categoryDepartmentMap = {
    'Water Supply': 'Water Supply Department',
    Electricity: 'Electricity Board',
    Road: 'Public Works Department',
    Sanitation: 'Sanitation & Waste Management',
    Traffic: 'Traffic Control Department',
    Safety: 'Police Department',
    Healthcare: 'Health & Wellness Department',
    Other: 'General Services',
  };

  return categoryDepartmentMap[category] || 'General Services';
}

module.exports = { analyzeComplaint };
