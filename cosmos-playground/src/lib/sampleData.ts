/**
 * Sample Schema Data
 *
 * Provides realistic sample schemas for demonstrating the Cosmos Playground
 * functionality. These samples showcase various field types, layouts, and features.
 */

import type { CosmosProject, CosmosSchema } from '@/types/cosmos';

// Contact Form Sample
export const contactFormSample: CosmosSchema = {
  fieldDef: {
    version: '1.0.0',
    name: 'Contact Form',
    description: 'A comprehensive contact form with various field types',
    fields: [
      {
        id: 'firstName',
        type: 'input',
        name: 'firstName',
        label: 'First Name',
        description: 'Your first name',
        props: {
          placeholder: 'Enter your first name',
        },
        validation: [
          { rule: 'required', message: 'First name is required' },
          { rule: 'minLength', value: 2, message: 'First name must be at least 2 characters' },
        ],
      },
      {
        id: 'lastName',
        type: 'input',
        name: 'lastName',
        label: 'Last Name',
        description: 'Your last name',
        props: {
          placeholder: 'Enter your last name',
        },
        validation: [
          { rule: 'required', message: 'Last name is required' },
          { rule: 'minLength', value: 2, message: 'Last name must be at least 2 characters' },
        ],
      },
      {
        id: 'email',
        type: 'email',
        name: 'email',
        label: 'Email Address',
        description: 'Your email address for correspondence',
        props: {
          placeholder: 'you@example.com',
        },
        validation: [
          { rule: 'required', message: 'Email is required' },
          { rule: 'email', message: 'Please enter a valid email address' },
        ],
      },
      {
        id: 'phone',
        type: 'tel',
        name: 'phone',
        label: 'Phone Number',
        description: 'Your contact phone number (optional)',
        props: {
          placeholder: '+1 (555) 123-4567',
        },
        validation: [
          { rule: 'pattern', value: '^\\+?[1-9]\\d{1,14}$', message: 'Please enter a valid phone number' },
        ],
      },
      {
        id: 'company',
        type: 'input',
        name: 'company',
        label: 'Company',
        description: 'Your company or organization (optional)',
        props: {
          placeholder: 'Acme Corp',
        },
      },
      {
        id: 'inquiryType',
        type: 'select',
        name: 'inquiryType',
        label: 'Inquiry Type',
        description: 'What type of inquiry is this?',
        props: {
          placeholder: 'Select inquiry type',
          options: [
            { label: 'General Question', value: 'general' },
            { label: 'Technical Support', value: 'support' },
            { label: 'Sales Inquiry', value: 'sales' },
            { label: 'Partnership', value: 'partnership' },
            { label: 'Bug Report', value: 'bug' },
            { label: 'Feature Request', value: 'feature' },
          ],
        },
        validation: [
          { rule: 'required', message: 'Please select an inquiry type' },
        ],
      },
      {
        id: 'priority',
        type: 'radio',
        name: 'priority',
        label: 'Priority Level',
        description: 'How urgent is your inquiry?',
        defaultValue: 'medium',
        props: {
          options: [
            { label: 'Low', value: 'low', description: 'General questions, non-urgent' },
            { label: 'Medium', value: 'medium', description: 'Standard business inquiry' },
            { label: 'High', value: 'high', description: 'Urgent issue or time-sensitive' },
            { label: 'Critical', value: 'critical', description: 'System down or blocking issue' },
          ],
        },
        validation: [
          { rule: 'required', message: 'Please select a priority level' },
        ],
      },
      {
        id: 'subject',
        type: 'input',
        name: 'subject',
        label: 'Subject',
        description: 'Brief summary of your inquiry',
        props: {
          placeholder: 'Brief description of your inquiry',
        },
        validation: [
          { rule: 'required', message: 'Subject is required' },
          { rule: 'maxLength', value: 100, message: 'Subject must be less than 100 characters' },
        ],
      },
      {
        id: 'message',
        type: 'textarea',
        name: 'message',
        label: 'Message',
        description: 'Detailed description of your inquiry',
        props: {
          placeholder: 'Please provide details about your inquiry...',
          rows: 5,
        },
        validation: [
          { rule: 'required', message: 'Message is required' },
          { rule: 'minLength', value: 20, message: 'Message must be at least 20 characters' },
          { rule: 'maxLength', value: 1000, message: 'Message must be less than 1000 characters' },
        ],
      },
      {
        id: 'newsletter',
        type: 'checkbox',
        name: 'newsletter',
        label: 'Subscribe to Newsletter',
        description: 'Receive updates and news about our products',
        defaultValue: false,
      },
      {
        id: 'terms',
        type: 'checkbox',
        name: 'terms',
        label: 'I agree to the Terms of Service',
        description: 'Please read and accept our terms of service',
        validation: [
          { rule: 'required', message: 'You must agree to the terms of service' },
        ],
      },
    ],
  },
  layout: {
    version: '1.0.0',
    name: 'Contact Form Layout',
    description: 'Responsive layout for contact form',
    root: {
      id: 'root',
      type: 'stack',
      className: 'space-y-6',
      children: [
        {
          id: 'nameSection',
          type: 'card',
          title: 'Personal Information',
          children: [
            {
              id: 'nameRow',
              type: 'grid',
              columns: 2,
              gap: 4,
              fields: ['firstName', 'lastName'],
            },
            {
              id: 'contactRow',
              type: 'grid',
              columns: 2,
              gap: 4,
              fields: ['email', 'phone'],
            },
            {
              id: 'companyRow',
              type: 'stack',
              fields: ['company'],
            },
          ],
        },
        {
          id: 'inquirySection',
          type: 'card',
          title: 'Inquiry Details',
          children: [
            {
              id: 'inquiryTypeRow',
              type: 'grid',
              columns: 2,
              gap: 4,
              fields: ['inquiryType', 'priority'],
            },
            {
              id: 'messageSection',
              type: 'stack',
              gap: 4,
              fields: ['subject', 'message'],
            },
          ],
        },
        {
          id: 'preferencesSection',
          type: 'card',
          title: 'Preferences',
          children: [
            {
              id: 'checkboxes',
              type: 'stack',
              gap: 3,
              fields: ['newsletter', 'terms'],
            },
          ],
        },
      ],
    },
  },
  registry: {
    version: '1.0.0',
    name: 'Contact Form Registry',
    description: 'Component registry for contact form',
    components: [
      { type: 'input', component: 'InputField', category: 'Form Controls' },
      { type: 'email', component: 'EmailField', category: 'Form Controls' },
      { type: 'tel', component: 'PhoneField', category: 'Form Controls' },
      { type: 'textarea', component: 'TextareaField', category: 'Form Controls' },
      { type: 'select', component: 'SelectField', category: 'Form Controls' },
      { type: 'radio', component: 'RadioGroupField', category: 'Form Controls' },
      { type: 'checkbox', component: 'CheckboxField', category: 'Form Controls' },
    ],
  },
};

// Survey Form Sample
export const surveyFormSample: CosmosSchema = {
  fieldDef: {
    version: '1.0.0',
    name: 'Customer Survey',
    description: 'Multi-stage customer satisfaction survey',
    fields: [
      {
        id: 'customerName',
        type: 'input',
        name: 'customerName',
        label: 'Your Name',
        props: { placeholder: 'Enter your name' },
        validation: [{ rule: 'required', message: 'Name is required' }],
      },
      {
        id: 'email',
        type: 'email',
        name: 'email',
        label: 'Email Address',
        props: { placeholder: 'your@email.com' },
        validation: [
          { rule: 'required', message: 'Email is required' },
          { rule: 'email', message: 'Valid email required' },
        ],
      },
      {
        id: 'overallSatisfaction',
        type: 'rating',
        name: 'overallSatisfaction',
        label: 'Overall Satisfaction',
        description: 'Rate your overall experience with our service',
        props: { max: 5 },
        validation: [{ rule: 'required', message: 'Please provide a rating' }],
      },
      {
        id: 'recommendation',
        type: 'slider',
        name: 'recommendation',
        label: 'Likelihood to Recommend',
        description: 'How likely are you to recommend us to a friend? (0-10)',
        props: { min: 0, max: 10, step: 1 },
        defaultValue: 5,
      },
      {
        id: 'serviceAspects',
        type: 'multiselect',
        name: 'serviceAspects',
        label: 'Best Service Aspects',
        description: 'What did you like most about our service?',
        props: {
          options: [
            { label: 'Fast Response Time', value: 'speed' },
            { label: 'Helpful Staff', value: 'staff' },
            { label: 'Easy to Use', value: 'usability' },
            { label: 'Good Value', value: 'value' },
            { label: 'Reliable Service', value: 'reliability' },
            { label: 'Clear Communication', value: 'communication' },
          ],
        },
      },
      {
        id: 'improvements',
        type: 'textarea',
        name: 'improvements',
        label: 'Suggested Improvements',
        description: 'What could we do better?',
        props: {
          placeholder: 'Share your suggestions for improvement...',
          rows: 4,
        },
      },
      {
        id: 'contactPreference',
        type: 'radio',
        name: 'contactPreference',
        label: 'Preferred Contact Method',
        props: {
          options: [
            { label: 'Email', value: 'email' },
            { label: 'Phone', value: 'phone' },
            { label: 'SMS/Text', value: 'sms' },
            { label: 'No Contact', value: 'none' },
          ],
        },
        defaultValue: 'email',
      },
    ],
  },
  stages: {
    version: '1.0.0',
    name: 'Survey Stages',
    description: 'Multi-step survey flow',
    stages: [
      {
        id: 'intro',
        name: 'Introduction',
        title: 'Welcome to Our Survey',
        description: 'Please provide your basic information',
        fields: ['customerName', 'email'],
        navigation: {
          showPrevious: false,
          nextLabel: 'Continue to Survey',
        },
      },
      {
        id: 'satisfaction',
        name: 'Satisfaction',
        title: 'Rate Your Experience',
        description: 'Tell us about your overall experience',
        fields: ['overallSatisfaction', 'recommendation', 'serviceAspects'],
        navigation: {
          previousLabel: 'Back',
          nextLabel: 'Continue',
        },
      },
      {
        id: 'feedback',
        name: 'Feedback',
        title: 'Additional Feedback',
        description: 'Help us improve our service',
        fields: ['improvements', 'contactPreference'],
        navigation: {
          previousLabel: 'Back',
          nextLabel: 'Submit Survey',
        },
      },
    ],
    navigation: {
      showProgress: true,
      showStageNumbers: true,
      allowRandomAccess: false,
    },
  },
  layout: {
    version: '1.0.0',
    name: 'Survey Layout',
    root: {
      id: 'root',
      type: 'stack',
      className: 'max-w-2xl mx-auto space-y-6',
      children: [
        {
          id: 'surveyContent',
          type: 'card',
          className: 'p-8',
          children: [
            {
              id: 'fieldContainer',
              type: 'stack',
              gap: 6,
              fields: ['customerName', 'email', 'overallSatisfaction', 'recommendation', 'serviceAspects', 'improvements', 'contactPreference'],
            },
          ],
        },
      ],
    },
  },
  registry: {
    version: '1.0.0',
    name: 'Survey Registry',
    components: [
      { type: 'input', component: 'InputField' },
      { type: 'email', component: 'EmailField' },
      { type: 'textarea', component: 'TextareaField' },
      { type: 'radio', component: 'RadioGroupField' },
      { type: 'multiselect', component: 'MultiSelectField' },
      { type: 'rating', component: 'RatingField' },
      { type: 'slider', component: 'SliderField' },
    ],
  },
};

// Registration Form Sample
export const registrationFormSample: CosmosSchema = {
  fieldDef: {
    version: '1.0.0',
    name: 'User Registration',
    description: 'Complete user registration form',
    fields: [
      {
        id: 'username',
        type: 'input',
        name: 'username',
        label: 'Username',
        props: { placeholder: 'Choose a username' },
        validation: [
          { rule: 'required', message: 'Username is required' },
          { rule: 'minLength', value: 3, message: 'Username must be at least 3 characters' },
          { rule: 'pattern', value: '^[a-zA-Z0-9_]+$', message: 'Username can only contain letters, numbers, and underscores' },
        ],
      },
      {
        id: 'email',
        type: 'email',
        name: 'email',
        label: 'Email Address',
        props: { placeholder: 'your@email.com' },
        validation: [
          { rule: 'required', message: 'Email is required' },
          { rule: 'email', message: 'Please enter a valid email address' },
        ],
      },
      {
        id: 'password',
        type: 'password',
        name: 'password',
        label: 'Password',
        props: { placeholder: 'Create a strong password' },
        validation: [
          { rule: 'required', message: 'Password is required' },
          { rule: 'minLength', value: 8, message: 'Password must be at least 8 characters' },
        ],
      },
      {
        id: 'confirmPassword',
        type: 'password',
        name: 'confirmPassword',
        label: 'Confirm Password',
        props: { placeholder: 'Re-enter your password' },
        validation: [
          { rule: 'required', message: 'Please confirm your password' },
        ],
      },
      {
        id: 'dateOfBirth',
        type: 'date',
        name: 'dateOfBirth',
        label: 'Date of Birth',
        validation: [
          { rule: 'required', message: 'Date of birth is required' },
        ],
      },
      {
        id: 'country',
        type: 'select',
        name: 'country',
        label: 'Country',
        props: {
          placeholder: 'Select your country',
          searchable: true,
          options: [
            { label: 'United States', value: 'US' },
            { label: 'Canada', value: 'CA' },
            { label: 'United Kingdom', value: 'UK' },
            { label: 'Germany', value: 'DE' },
            { label: 'France', value: 'FR' },
            { label: 'Japan', value: 'JP' },
            { label: 'Australia', value: 'AU' },
          ],
        },
        validation: [
          { rule: 'required', message: 'Please select your country' },
        ],
      },
      {
        id: 'interests',
        type: 'multiselect',
        name: 'interests',
        label: 'Interests',
        description: 'Select your areas of interest',
        props: {
          options: [
            { label: 'Technology', value: 'tech' },
            { label: 'Sports', value: 'sports' },
            { label: 'Music', value: 'music' },
            { label: 'Travel', value: 'travel' },
            { label: 'Cooking', value: 'cooking' },
            { label: 'Reading', value: 'reading' },
            { label: 'Photography', value: 'photography' },
          ],
        },
      },
      {
        id: 'marketing',
        type: 'checkbox',
        name: 'marketing',
        label: 'Email Marketing',
        description: 'I would like to receive marketing emails',
        defaultValue: false,
      },
      {
        id: 'terms',
        type: 'checkbox',
        name: 'terms',
        label: 'Terms and Conditions',
        description: 'I agree to the terms and conditions',
        validation: [
          { rule: 'required', message: 'You must agree to the terms and conditions' },
        ],
      },
    ],
  },
  layout: {
    version: '1.0.0',
    name: 'Registration Layout',
    root: {
      id: 'root',
      type: 'stack',
      className: 'max-w-md mx-auto space-y-6',
      children: [
        {
          id: 'accountSection',
          type: 'card',
          title: 'Account Information',
          children: [
            {
              id: 'accountFields',
              type: 'stack',
              gap: 4,
              fields: ['username', 'email', 'password', 'confirmPassword'],
            },
          ],
        },
        {
          id: 'personalSection',
          type: 'card',
          title: 'Personal Information',
          children: [
            {
              id: 'personalFields',
              type: 'stack',
              gap: 4,
              fields: ['dateOfBirth', 'country', 'interests'],
            },
          ],
        },
        {
          id: 'preferencesSection',
          type: 'card',
          title: 'Preferences',
          children: [
            {
              id: 'preferencesFields',
              type: 'stack',
              gap: 3,
              fields: ['marketing', 'terms'],
            },
          ],
        },
      ],
    },
  },
  registry: {
    version: '1.0.0',
    name: 'Registration Registry',
    components: [
      { type: 'input', component: 'InputField' },
      { type: 'email', component: 'EmailField' },
      { type: 'password', component: 'PasswordField' },
      { type: 'date', component: 'DateField' },
      { type: 'select', component: 'SelectField' },
      { type: 'multiselect', component: 'MultiSelectField' },
      { type: 'checkbox', component: 'CheckboxField' },
    ],
  },
};

// Sample projects array
export const sampleProjects: CosmosProject[] = [
  {
    id: 'contact-form',
    name: 'Contact Form',
    description: 'A comprehensive contact form with various field types and validation',
    version: '1.0.0',
    status: 'published',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-20T14:30:00Z',
    author: 'Demo User',
    schema: contactFormSample,
  },
  {
    id: 'customer-survey',
    name: 'Customer Survey',
    description: 'Multi-stage customer satisfaction survey with ratings and feedback',
    version: '1.2.0',
    status: 'review',
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-01-22T11:15:00Z',
    author: 'Demo User',
    schema: surveyFormSample,
  },
  {
    id: 'user-registration',
    name: 'User Registration',
    description: 'Complete user registration form with account setup and preferences',
    version: '2.0.0',
    status: 'draft',
    createdAt: '2024-01-25T16:00:00Z',
    updatedAt: '2024-01-25T16:00:00Z',
    author: 'Demo User',
    schema: registrationFormSample,
  },
];

// Utility function to get random sample
export function getRandomSample(): CosmosProject {
  const samples = [
    { ...sampleProjects[0], id: `contact-${Date.now()}` },
    { ...sampleProjects[1], id: `survey-${Date.now()}` },
    { ...sampleProjects[2], id: `registration-${Date.now()}` },
  ];

  return samples[Math.floor(Math.random() * samples.length)];
}

// Get sample by type
export function getSampleByType(type: 'contact' | 'survey' | 'registration'): CosmosProject {
  const sampleMap = {
    contact: { ...sampleProjects[0], id: `contact-${Date.now()}` },
    survey: { ...sampleProjects[1], id: `survey-${Date.now()}` },
    registration: { ...sampleProjects[2], id: `registration-${Date.now()}` },
  };

  return sampleMap[type];
}

// Default sample schema for new projects
export const defaultSampleSchema: CosmosSchema = {
  fieldDef: {
    version: '1.0.0',
    name: 'Sample Form',
    description: 'A basic form to get you started',
    fields: [
      {
        id: 'name',
        type: 'input',
        name: 'name',
        label: 'Full Name',
        props: { placeholder: 'Enter your full name' },
        validation: [{ rule: 'required', message: 'Name is required' }],
      },
      {
        id: 'email',
        type: 'email',
        name: 'email',
        label: 'Email Address',
        props: { placeholder: 'your@email.com' },
        validation: [
          { rule: 'required', message: 'Email is required' },
          { rule: 'email', message: 'Please enter a valid email address' },
        ],
      },
      {
        id: 'message',
        type: 'textarea',
        name: 'message',
        label: 'Message',
        props: { placeholder: 'Your message here...', rows: 4 },
        validation: [{ rule: 'required', message: 'Message is required' }],
      },
    ],
  },
  layout: {
    version: '1.0.0',
    name: 'Simple Layout',
    root: {
      id: 'root',
      type: 'stack',
      className: 'space-y-4',
      fields: ['name', 'email', 'message'],
    },
  },
  registry: {
    version: '1.0.0',
    name: 'Basic Registry',
    components: [
      { type: 'input', component: 'InputField' },
      { type: 'email', component: 'EmailField' },
      { type: 'textarea', component: 'TextareaField' },
    ],
  },
};
