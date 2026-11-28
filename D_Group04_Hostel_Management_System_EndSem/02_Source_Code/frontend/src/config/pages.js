const field = (name, label, type = 'text', extra = {}) => ({ name, label, type, ...extra });
const select = (name, label, source, extra = {}) =>
  field(name, label, 'number', { source, ...extra });
const choice = (name, label, options, extra = {}) =>
  field(name, label, 'select', { options, ...extra });
const text = (name, label, extra = {}) => field(name, label, 'textarea', extra);
const student = () => select('studentId', 'Student', 'students');
const id = (label = 'Record') => select('id', label, 'records');
const reason = () => text('reason', 'Reason');
const date = (name, label) => field(name, label, 'date');
const decision = choice('decision', 'Decision', ['APPROVED', 'REJECTED']);
const page = (title, endpoint, columns, extra = {}) => ({
  title,
  endpoint,
  columns,
  fields: [],
  ...extra,
});
const action = (label, endpoint, fields, extra = {}) => ({
  label,
  endpoint,
  fields,
  method: 'patch',
  ...extra,
});
const roomFields = [
  field('floor', 'Floor', 'number', { min: 0 }),
  field('capacity', 'Beds', 'number', { min: 1 }),
  choice('status', 'Room status', ['AVAILABLE', 'MAINTENANCE', 'CLOSED']),
  select('allowed_year', 'Reserved academic year', 'years', { required: false }),
];
const studentFields = [
  field('department', 'Department'),
  field('year', 'Academic year', 'number', { min: 1, max: 10 }),
  field('guardian_name', 'Guardian name', 'text', { required: false, nullable: true }),
  field('guardian_phone', 'Guardian phone', 'tel', { required: false, nullable: true }),
  text('address', 'Address', { required: false, nullable: true }),
];

const roomFilters = [
  select('hostelId', 'Hostel block', 'hostels', { required: false }),
  field('floor', 'Floor', 'number', { min: 0, required: false }),
  field('capacity', 'Beds per room', 'number', { min: 1, required: false }),
  choice(
    'vacant',
    'Availability',
    [
      { value: 'true', label: 'Vacant rooms only' },
      { value: 'false', label: 'All rooms' },
    ],
    { required: false }
  ),
];
const rangeFilters = [
  { ...date('from', 'From date'), required: false },
  { ...date('to', 'To date'), required: false },
];
const noticePage = () =>
  page('Notices', '/notices', ['title', 'content', 'posted_by_name', 'created_at'], {
    description: 'Updates from the hostel office and mess team.',
    kind: 'notices',
  });
const complaintCategories = ['Plumbing', 'Electrical', 'Furniture', 'Cleaning', 'Other'];
const complaintFilters = [
  choice('status', 'Status', ['OPEN', 'IN_PROGRESS', 'RESOLVED'], { required: false }),
  choice('category', 'Category', complaintCategories, { required: false }),
  field('q', 'Search', 'text', { required: false, placeholder: 'Student or description' }),
];
const feeFilters = [
  choice('status', 'Status', ['PENDING', 'PAID'], { required: false }),
  choice('feeType', 'Fee category', ['HOSTEL', 'MESS', 'FINE'], { required: false }),
];
const messPlansPage = () =>
  page('Mess plans', '/mess/plans', ['id', 'name', 'meals_per_day', 'rate_per_day'], {
    description: 'Configure meal plans and daily rates.',
    fields: [
      field('name', 'Plan name'),
      field('meals_per_day', 'Meals per day', 'number', { min: 1, max: 3 }),
      field('rate_per_day', 'Daily rate (INR)', 'number', { min: 0, step: '0.01' }),
    ],
    submitLabel: 'Add plan',
    actions: [
      action('Edit plan', '/mess/plans/:id', [
        id('Plan'),
        field('name', 'Plan name'),
        field('meals_per_day', 'Meals per day', 'number', { min: 1, max: 3 }),
        field('rate_per_day', 'Daily rate (INR)', 'number', { min: 0, step: '0.01' }),
      ]),
    ],
  });
const complaints = () =>
  page(
    'Complaints',
    '/complaints',
    ['id', 'student_name', 'category', 'description', 'status', 'assigned_name', 'created_at'],
    {
      description: 'Track maintenance from the first report to resolution.',
      filters: complaintFilters,
      actions: [
        action(
          'Assign staff',
          '/complaints/:id/assign',
          [id('Complaint'), select('assignedTo', 'Maintenance colleague', 'maintenance')],
          { eligible: (r) => r.status === 'OPEN' }
        ),
      ],
    }
  );
const roomList = (title = 'Rooms') =>
  page(
    title,
    '/rooms',
    [
      'id',
      'hostel_name',
      'room_number',
      'floor',
      'capacity',
      'current_occupancy',
      'allowed_year',
      'status',
    ],
    {
      description: 'Find free beds by block, floor and room size.',
      filters: roomFilters,
      kind: 'rooms',
      actions: [action('Edit room', '/rooms/:id', [id('Room'), ...roomFields])],
    }
  );
const allotments = () =>
  page(
    'Allotments',
    '/allotments',
    ['id', 'student_name', 'reg_no', 'hostel_name', 'room_number', 'from_date'],
    {
      description: 'Assign a bed or vacate an existing allocation.',
      fields: [student(), select('roomId', 'Available room', 'vacantRooms')],
      submitLabel: 'Allot room',
      actions: [
        action('Vacate room', '/allotments/:id/vacate', [id('Allotment')], {
          confirm: 'This will release the student’s bed.',
        }),
      ],
    }
  );
const changes = () =>
  page(
    'Room changes',
    '/room-changes',
    ['id', 'student_name', 'current_room', 'requested_room', 'reason', 'status'],
    {
      description: 'Review student requests before moving their allocation.',
      actions: [
        action('Review request', '/room-changes/:id/decision', [id('Request'), decision], {
          eligible: (r) => r.status === 'PENDING',
        }),
      ],
    }
  );
const leaves = () =>
  page(
    'Leave approvals',
    '/leaves',
    ['id', 'student_name', 'from_date', 'to_date', 'reason', 'status'],
    {
      description: 'Approved leave also feeds the monthly mess rebate.',
      filters: [
        choice('status', 'Status', ['PENDING', 'APPROVED', 'REJECTED'], { required: false }),
      ],
      actions: [
        action('Review leave', '/leaves/:id/decision', [id('Leave request'), decision], {
          eligible: (r) => r.status === 'PENDING',
        }),
      ],
    }
  );
const fees = () =>
  page(
    'Fees',
    '/fees',
    [
      'id',
      'student_name',
      'reg_no',
      'fee_type',
      'description',
      'amount',
      'paid_amount',
      'balance',
      'due_date',
      'status',
    ],
    {
      description: 'Record hostel fees, mess charges, fines and payments.',
      filters: [...feeFilters, select('studentId', 'Student', 'students', { required: false })],
      fields: [
        student(),
        choice('feeType', 'Fee category', ['HOSTEL', 'MESS', 'FINE']),
        field('amount', 'Amount (INR)', 'number', { min: 0.01, step: '0.01' }),
        date('dueDate', 'Due date'),
        field('description', 'Description', 'text', { required: false }),
      ],
      submitLabel: 'Create fee',
      actions: [
        action(
          'Record payment',
          '/fees/:id/payments',
          [
            id('Fee'),
            field('amount', 'Payment amount (INR)', 'number', { min: 0.01, step: '0.01' }),
            choice('method', 'Payment method', ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD']),
          ],
          { method: 'post', eligible: (r) => r.status === 'PENDING' }
        ),
      ],
    }
  );
const reports = [
  page(
    'Occupancy report',
    '/reports/occupancy',
    ['name', 'total_capacity', 'current_occupancy', 'vacant_beds'],
    {
      description: 'Capacity and occupied beds across hostel blocks.',
      kind: 'occupancy',
      export: true,
    }
  ),
  page('Mess count', '/reports/mess-count', ['menu_date', 'meal_type', 'present_count'], {
    description: 'Recorded meal attendance over a selected date range.',
    filters: rangeFilters,
    export: true,
  }),
  page('Defaulters', '/reports/defaulters', ['student_id', 'reg_no', 'name', 'amount_owed'], {
    description: 'Outstanding balances after partial and full payments.',
    export: true,
  }),
  page('Leave report', '/reports/leaves', ['status', 'count'], {
    description: 'Leave decisions by request start date.',
    filters: rangeFilters,
    export: true,
  }),
];
const hostelPage = () =>
  page('Hostels', '/hostels', ['id', 'name', 'gender_type', 'total_floors', 'warden_name'], {
    description: 'Manage hostel blocks and their wardens.',
    fields: [
      field('name', 'Block name'),
      choice('gender_type', 'Hostel type', ['MALE', 'FEMALE']),
      field('total_floors', 'Floors', 'number', { min: 1 }),
      select('warden_id', 'Warden', 'wardens', { required: false }),
    ],
    submitLabel: 'Add hostel',
    actions: [
      action('Edit hostel', '/hostels/:id', [
        id('Hostel'),
        field('name', 'Block name'),
        field('total_floors', 'Floors', 'number', { min: 1 }),
        select('warden_id', 'Warden', 'wardens', { required: false }),
      ]),
    ],
  });
const editableRooms = () => ({
  ...roomList(),
  fields: [
    select('hostel_id', 'Hostel block', 'hostels'),
    field('room_number', 'Room number'),
    field('floor', 'Floor', 'number', { min: 0 }),
    field('capacity', 'Beds', 'number', { min: 1 }),
    select('allowed_year', 'Reserved academic year', 'years', { required: false }),
  ],
  submitLabel: 'Add room',
});
const publishNotices = () => ({
  ...noticePage(),
  fields: [field('title', 'Title'), text('content', 'Notice')],
  submitLabel: 'Publish notice',
});
const dashboard = () =>
  page('Overview', '/reports/summary', [], {
    kind: 'dashboard',
    description: 'A clear view of your hostel day.',
  });
export const rolePages = {
  ADMIN: [
    dashboard(),
    page('Users', '/users', ['id', 'name', 'email', 'role', 'is_active'], {
      description: 'Manage staff accounts and access. Register students in Students.',
      filters: [
        field('q', 'Search', 'text', { required: false, placeholder: 'Name or email' }),
        choice(
          'role',
          'Role',
          ['ADMIN', 'WARDEN', 'MESS_MANAGER', 'STUDENT', 'SECURITY', 'MAINTENANCE'],
          { required: false }
        ),
        choice(
          'is_active',
          'Access',
          [
            { value: 'true', label: 'Active' },
            { value: 'false', label: 'Inactive' },
          ],
          { required: false }
        ),
      ],
      fields: [
        field('name', 'Full name'),
        field('email', 'Email', 'email'),
        field('password', 'Temporary password', 'password', { minLength: 8 }),
        choice('role', 'Role', ['ADMIN', 'WARDEN', 'MESS_MANAGER', 'SECURITY', 'MAINTENANCE']),
        field('phone', 'Phone', 'tel', { required: false }),
      ],
      submitLabel: 'Add staff account',
      actions: [
        action('Edit access', '/users/:id', [
          id('Account'),
          field('name', 'Full name'),
          field('phone', 'Phone', 'tel', { required: false }),
          choice('role', 'Role', [
            'ADMIN',
            'WARDEN',
            'MESS_MANAGER',
            'STUDENT',
            'SECURITY',
            'MAINTENANCE',
          ]),
          choice(
            'is_active',
            'Account access',
            [
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' },
            ],
            { boolean: true }
          ),
        ]),
      ],
    }),
    page(
      'Students',
      '/students',
      ['id', 'name', 'reg_no', 'department', 'year', 'gender', 'email'],
      {
        description: 'Register residents and maintain their academic and guardian details.',
        filters: [
          field('q', 'Search', 'text', { required: false, placeholder: 'Name, reg no or dept' }),
          field('department', 'Department', 'text', { required: false }),
          select('year', 'Academic year', 'years', { required: false }),
        ],
        fields: [
          field('name', 'Full name'),
          field('email', 'Email', 'email'),
          field('password', 'Temporary password', 'password', { minLength: 8 }),
          field('phone', 'Phone', 'tel', { required: false }),
          field('reg_no', 'Registration number'),
          choice('gender', 'Gender', ['MALE', 'FEMALE', 'OTHER']),
          ...studentFields,
        ],
        submitLabel: 'Register student',
        actions: [
          action('Edit profile', '/students/:id', [
            id('Student'),
            field('name', 'Full name'),
            field('phone', 'Phone', 'tel', { required: false, nullable: true }),
            ...studentFields,
          ]),
        ],
      }
    ),
    hostelPage(),
    editableRooms(),
    allotments(),
    changes(),
    leaves(),
    fees(),
    messPlansPage(),
    complaints(),
    publishNotices(),
    ...reports,
    page(
      'Audit log',
      '/reports/audit',
      ['created_at', 'performed_by', 'action', 'entity', 'entity_id'],
      {
        description: 'Recorded allotment, approval, billing and payment events.',
        filters: [
          choice(
            'entity',
            'Entity',
            ['room_allotments', 'leave_requests', 'mess_bills', 'payments'],
            { required: false }
          ),
          choice(
            'action',
            'Action',
            [
              'ROOM_ALLOTTED',
              'ROOM_VACATED',
              'ROOM_CHANGED',
              'LEAVE_DECIDED',
              'LEAVE_CANCELLED',
              'BILL_GENERATED',
              'PAYMENT_RECORDED',
            ],
            { required: false }
          ),
          ...rangeFilters,
        ],
      }
    ),
  ],
  WARDEN: [
    dashboard(),
    hostelPage(),
    editableRooms(),
    allotments(),
    changes(),
    leaves(),
    complaints(),
    publishNotices(),
    ...reports,
  ],
  STUDENT: [
    dashboard(),
    page(
      'My profile',
      '/students/me',
      [
        'name',
        'reg_no',
        'department',
        'year',
        'gender',
        'email',
        'phone',
        'guardian_name',
        'guardian_phone',
        'address',
      ],
      {
        kind: 'profile',
        single: true,
        description:
          'Your registered academic and contact details. Contact the office to correct them.',
      }
    ),
    page(
      'My room',
      '/allotments/me',
      ['hostel_name', 'room_number', 'floor', 'from_date', 'roommates_summary', 'status'],
      { single: true, kind: 'profile', description: 'Your current hostel allocation.' }
    ),
    page(
      'Room change',
      '/room-changes',
      ['id', 'current_room', 'requested_room', 'reason', 'status'],
      {
        fields: [select('requestedRoomId', 'Preferred available room', 'vacantRooms'), reason()],
        submitLabel: 'Request room change',
        description: 'Choose a preferred room and track the warden’s decision.',
      }
    ),
    page('Mess menu', '/mess/menu', ['menu_date', 'meal_type', 'items'], {
      kind: 'menu',
      filters: [{ ...date('date', 'Menu date'), required: false }],
      description: 'See what the mess team has planned.',
    }),
    page(
      'Mess enrolment',
      '/mess/enrolments',
      ['id', 'plan_name', 'rate_per_day', 'start_date', 'end_date', 'status'],
      {
        fields: [select('planId', 'Meal plan', 'plans'), date('startDate', 'Start date')],
        submitLabel: 'Enrol in mess',
        description: 'Choose a meal plan or end an active enrolment.',
        actions: [
          action('End enrolment', '/mess/enrolments/:id/end', [id('Enrolment')], {
            eligible: (r) => r.status === 'ACTIVE',
          }),
        ],
      }
    ),
    page(
      'Mess bills',
      '/mess/bills',
      [
        'id',
        'month',
        'year',
        'billable_days',
        'rate_per_day',
        'extras',
        'rebate',
        'total_amount',
        'status',
      ],
      { description: 'Your monthly charges and approved-leave rebates.' }
    ),
    page('Mess feedback', '/mess/feedback', ['meal_type', 'rating', 'comments', 'feedback_date'], {
      fields: [
        choice('mealType', 'Meal', ['BREAKFAST', 'LUNCH', 'DINNER']),
        choice(
          'rating',
          'Rating',
          [
            { value: 1, label: '1 · Poor' },
            { value: 2, label: '2 · Fair' },
            { value: 3, label: '3 · Good' },
            { value: 4, label: '4 · Very good' },
            { value: 5, label: '5 · Excellent' },
          ],
          { numeric: true }
        ),
        text('comments', 'Comments', { required: false }),
      ],
      submitLabel: 'Send feedback',
      description: 'One rating per meal each day. Tell the team what could improve.',
    }),
    page('Leave', '/leaves/me', ['id', 'from_date', 'to_date', 'reason', 'status'], {
      fields: [date('fromDate', 'From date'), date('toDate', 'To date'), reason()],
      postEndpoint: '/leaves',
      submitLabel: 'Request leave',
      description: 'Request an outpass and follow its approval status.',
      actions: [
        action('Cancel request', '/leaves/:id/cancel', [id('Leave request')], {
          method: 'delete',
          confirm: 'This will remove your pending leave request.',
          eligible: (r) => r.status === 'PENDING',
        }),
      ],
    }),
    page(
      'Complaints',
      '/complaints',
      ['id', 'category', 'description', 'status', 'assigned_name', 'created_at'],
      {
        filters: complaintFilters.slice(0, 2),
        fields: [
          choice('category', 'Category', complaintCategories),
          text('description', 'What needs attention?'),
        ],
        submitLabel: 'Report an issue',
        description: 'Describe the issue so the maintenance team can help.',
      }
    ),
    page(
      'Fees',
      '/fees',
      ['id', 'fee_type', 'description', 'amount', 'paid_amount', 'balance', 'due_date', 'status'],
      {
        filters: feeFilters,
        description: 'Your fees, recorded payments and outstanding balance.',
      }
    ),
    noticePage(),
  ],
  MESS_MANAGER: [
    dashboard(),
    page('Menu', '/mess/menu', ['id', 'menu_date', 'meal_type', 'items'], {
      kind: 'menu',
      fields: [
        date('menuDate', 'Date'),
        choice('mealType', 'Meal', ['BREAKFAST', 'LUNCH', 'DINNER']),
        text('items', 'Menu items'),
      ],
      submitLabel: 'Save menu',
      headerActions: [
        action(
          'Copy previous week’s menu',
          '/mess/menu/copy-week',
          [date('targetStartDate', 'Target week start date')],
          {
            method: 'post',
            confirm: 'Copies the prior 7 days of menu items into the 7 days starting on this date.',
          }
        ),
      ],
      description: 'Saving the same date and meal updates the existing menu.',
      filters: [{ ...date('date', 'Menu date'), required: false }],
    }),
    messPlansPage(),
    page(
      'Enrolments',
      '/mess/enrolments',
      ['id', 'student_name', 'reg_no', 'plan_name', 'start_date', 'end_date', 'status'],
      {
        fields: [
          student(),
          select('planId', 'Meal plan', 'plans'),
          date('startDate', 'Start date'),
        ],
        submitLabel: 'Enrol student',
        actions: [
          action('End enrolment', '/mess/enrolments/:id/end', [id('Enrolment')], {
            eligible: (r) => r.status === 'ACTIVE',
          }),
        ],
        description: 'Maintain meal plan enrolments for residents.',
      }
    ),
    page(
      'Attendance',
      '/mess/attendance',
      ['id', 'student_name', 'menu_date', 'meal_type', 'status'],
      {
        fields: [
          student(),
          select('menuId', 'Date and meal', 'menu'),
          choice('status', 'Attendance', ['PRESENT', 'ABSENT']),
        ],
        submitLabel: 'Save attendance',
        description: 'Repeat marking updates the existing meal record.',
      }
    ),
    page(
      'Generate bills',
      '/mess/bills',
      [
        'id',
        'student_name',
        'reg_no',
        'month',
        'year',
        'billable_days',
        'rate_per_day',
        'rebate',
        'extras',
        'total_amount',
        'status',
      ],
      {
        fields: [
          student(),
          field('month', 'Month (1–12)', 'number', { min: 1, max: 12 }),
          field('year', 'Year', 'number', { min: 2000 }),
          field('extras', 'Extras (INR)', 'number', { min: 0, step: '0.01', required: false }),
        ],
        postEndpoint: '/mess/bills/generate',
        submitLabel: 'Generate bill',
        description: 'Enrolled days less approved leave, plus extras. Each month is billed once.',
      }
    ),
    page(
      'Feedback',
      '/mess/feedback',
      ['student_name', 'reg_no', 'meal_type', 'rating', 'comments', 'feedback_date'],
      { description: 'Student suggestions and meal ratings.' }
    ),
    page(
      'Feedback insights',
      '/mess/feedback/insights',
      ['meal_type', 'responses', 'avg_rating', 'sentiment', 'top_keywords', 'summary'],
      {
        description: 'Sentiment and recurring themes across recent meal ratings.',
        export: true,
      }
    ),
    noticePage(),
  ],
  SECURITY: [
    dashboard(),
    page(
      'Visitor log',
      '/visitors',
      ['id', 'visitor_name', 'student_name', 'reg_no', 'relation', 'in_time', 'out_time'],
      {
        filters: [
          choice(
            'status',
            'Visit status',
            [
              { value: 'inside', label: 'Currently inside' },
              { value: 'exited', label: 'Checked out' },
            ],
            { required: false }
          ),
          field('q', 'Search', 'text', { required: false, placeholder: 'Visitor or student' }),
        ],
        fields: [
          student(),
          field('visitorName', 'Visitor name'),
          field('relation', 'Relation', 'text', { required: false }),
        ],
        submitLabel: 'Record entry',
        description: 'Log visitor arrivals and departures.',
        actions: [
          action('Record exit', '/visitors/:id/exit', [id('Visitor')], {
            eligible: (r) => !r.out_time,
          }),
        ],
      }
    ),
    page(
      'Today’s outpasses',
      '/leaves/outpasses/today',
      ['student_name', 'reg_no', 'from_date', 'to_date', 'reason'],
      { description: 'Approved leave that is valid today.' }
    ),
    noticePage(),
  ],
  MAINTENANCE: [
    dashboard(),
    page(
      'Assigned complaints',
      '/complaints',
      ['id', 'student_name', 'hostel_name', 'room_number', 'category', 'description', 'status'],
      {
        filters: complaintFilters,
        description: 'Your assigned repair requests and completed work.',
        actions: [
          action('Mark resolved', '/complaints/:id/status', [id('Complaint')], {
            staticBody: { status: 'RESOLVED' },
            eligible: (r) => r.status === 'IN_PROGRESS',
          }),
        ],
      }
    ),
    noticePage(),
  ],
};
export function slug(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
export function getPage(role, id) {
  return rolePages[role]?.find((p) => slug(p.title) === id);
}
export const roleNames = {
  ADMIN: 'Administration',
  WARDEN: 'Warden office',
  STUDENT: 'Student workspace',
  MESS_MANAGER: 'Mess office',
  SECURITY: 'Security desk',
  MAINTENANCE: 'Maintenance',
};
export const lookupEndpoints = {
  students: '/students/directory',
  hostels: '/hostels',
  vacantRooms: '/rooms?vacant=true',
  plans: '/mess/plans',
  menu: '/mess/menu',
  maintenance: '/users/staff',
  wardens: '/users/staff',
};
