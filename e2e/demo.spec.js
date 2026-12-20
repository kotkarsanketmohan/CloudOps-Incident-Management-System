
import { test, expect } from '@playwright/test';

test('CloudOps Complete Application Demonstration', async ({ page }) => {

  test.setTimeout(600000);

  const password = 'OrbitDemo42!';
  const incidentTitle = `Payment Gateway Service Outage ${Date.now()}`;

  const pause = async (ms = 1500) => {
    await page.waitForTimeout(ms);
  };

  const navigate = async (name) => {
    await page.getByRole('link', {
      name,
      exact: true
    }).click();

    await pause();
  };

  const login = async (email) => {
    await page.getByRole('textbox', {
      name: 'Email'
    }).fill(email);

    await page.getByRole('textbox', {
      name: 'Password'
    }).fill(password);

    await page.getByRole('button', {
      name: 'Sign in',
      exact: true
    }).click();

    await expect(
      page.getByRole('link', {
        name: 'Overview',
        exact: true
      })
    ).toBeVisible();

    await pause(2000);
  };

  const logout = async (initial) => {
    await page.getByText(initial, {
      exact: true
    }).click();

    await page.getByRole('group')
      .getByRole('button', {
        name: 'Sign out'
      }).click();

    await expect(
      page.getByRole('textbox', { name: 'Email' })
    ).toBeVisible();

    await pause();
  };

  // ==========================================
  // 1. LANDING PAGE
  // ==========================================

  console.log('Testing landing page...');

  await page.goto('http://localhost:5173/');

  await pause(2500);

  await page.evaluate(() => {
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'smooth'
    });
  });

  await pause(2500);

  await page.evaluate(() => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });

  await pause();

  await page.locator('#about')
    .getByRole('link', {
      name: 'Get started'
    }).click();

  await page.getByRole('link', {
    name: 'Already registered? Sign in'
  }).click();

  // ==========================================
  // 2. ADMIN LOGIN
  // ==========================================

  console.log('Testing Admin authentication...');

  await login('admin@cloudops.test');

  await navigate('Overview');

  // ==========================================
  // 3. ADMIN INCIDENT MANAGEMENT
  // ==========================================

  console.log('Testing incident management...');

  await navigate('Incidents');

  await page.getByRole('link', {
    name: 'INC-0001 · API Gateway'
  }).click();

  await pause();

  await page.getByRole('button', {
    name: 'Edit',
    exact: true
  }).click();

  await pause();

  await page.getByRole('button', {
    name: 'Close',
    exact: true
  }).click();

  // ==========================================
  // 4. ADMIN MODULES
  // ==========================================

  console.log('Testing Admin modules...');

  await navigate('Services');
  await navigate('Analytics');
  await navigate('Team');
  await navigate('Activity logs');
  await navigate('Notifications');

  const markRead = page.getByRole('button', {
    name: 'Mark read',
    exact: true
  });

  if (await markRead.count() > 0) {
    await markRead.first().click();
    await pause();
  }

  const markAllRead = page.getByRole('button', {
    name: 'Mark all read'
  });

  if (
    await markAllRead.isVisible() &&
    await markAllRead.isEnabled()
  ) {
    await markAllRead.click();
    await pause();
  }

  await navigate('Settings');
  await navigate('Overview');

  // ==========================================
  // 5. DARK AND LIGHT MODE
  // ==========================================

  console.log('Testing theme switching...');

  await page.getByRole('button', {
    name: 'Toggle theme'
  }).click();

  await pause(2000);

  await page.getByRole('button', {
    name: 'Toggle theme'
  }).click();

  await pause(2000);

  // ==========================================
  // 6. CREATE NEW INCIDENT
  // ==========================================

  console.log('Creating a new incident...');

  await page.getByRole('button', {
    name: 'New incident'
  }).click();

  await page.getByRole('textbox', {
    name: 'Title',
    exact: true
  }).fill(incidentTitle);

  await page.getByRole('textbox', {
    name: 'Description'
  }).fill(
    'The production payment gateway is returning HTTP 503 errors, preventing customers from completing transactions. Immediate investigation is required.'
  );

  await page.getByLabel(/Severity/)
    .selectOption('High');

  await page.getByLabel(/Category/)
    .selectOption('Application');

  // Select service dynamically.

  const serviceSelect = page.getByLabel(
    /Affected service/
  );

  const serviceValue = await serviceSelect
    .locator('option')
    .filter({ hasText: /API Gateway/i })
    .first()
    .getAttribute('value');

  await serviceSelect.selectOption(serviceValue);

  // Assign Neil Park dynamically.

  const engineerSelect = page.getByLabel(
    /Assign engineer/
  );

  const engineerValue = await engineerSelect
    .locator('option')
    .filter({ hasText: /Neil Park/i })
    .first()
    .getAttribute('value');

  await engineerSelect.selectOption(engineerValue);

  await page.getByRole('textbox', {
    name: 'Tags (comma separated)'
  }).fill('Payment, Production, Outage');

  await pause(2000);

  await page.getByRole('button', {
    name: 'Create incident'
  }).click();

  await pause(2500);

  // ==========================================
// 7. FIND NEWLY CREATED INCIDENT
// ==========================================

console.log('Finding newly created incident...');

await navigate('Incidents');

const incident = page.getByText(incidentTitle, {
  exact: true
}).first();

await expect(incident).toBeVisible({
  timeout: 15000
});

const incidentLink = incident.locator(
  'xpath=ancestor::a[1]'
);

if (await incidentLink.count() > 0) {
  await incidentLink.click();
} else {
  await incident.click();
}

await pause(2000);

const incidentHref = page.url();

await expect(
  page.getByText(incidentTitle, { exact: true }).first()
).toBeVisible();

console.log('Incident URL:', incidentHref);
  // ==========================================
  // 8. ADMIN LOGOUT
  // ==========================================

  await logout('S');

  // ==========================================
  // 9. ENGINEER LOGIN
  // ==========================================

  console.log('Testing Engineer authentication...');

  await login('engineer@cloudops.test');

  await navigate('Overview');

  await navigate('My incidents');

  await page.goto(incidentHref);

  await expect(
    page.getByText(incidentTitle, { exact: true }).first()
  ).toBeVisible();

  await pause();

  // ==========================================
  // 10. COMPLETE INCIDENT LIFECYCLE
  // ==========================================

  console.log('Testing incident status transitions...');

  await page.getByRole('button', {
    name: 'Move to Acknowledged'
  }).click();

  await expect(
    page.getByRole('button', {
      name: 'Move to Investigating'
    })
  ).toBeVisible();

  await pause(2000);

  await page.getByRole('button', {
    name: 'Move to Investigating'
  }).click();

  await expect(
    page.getByRole('button', {
      name: 'Move to In Progress'
    })
  ).toBeVisible();

  await pause(2000);

  await page.getByRole('button', {
    name: 'Move to In Progress'
  }).click();

  await pause(2000);

  // ==========================================
  // 11. ADD INCIDENT COMMENT
  // ==========================================

  console.log('Testing incident comments...');

  const commentBox = page.getByRole('textbox', {
    name: /comment/i
  }).first();

  if (await commentBox.isVisible()) {

    await commentBox.fill(
      'Initial investigation indicates database connection pool exhaustion.'
    );

    const commentButton = page.getByRole('button', {
      name: /^(add|post|send|submit) comment$/i
    }).first();

    if (await commentButton.isVisible()) {
      await commentButton.click();
      await pause();
    }
  }

  // ==========================================
  // 12. ROOT CAUSE AND RESOLUTION
  // ==========================================

  console.log('Testing incident resolution...');

  const rootCause = page.getByRole('textbox', {
    name: /root cause/i
  }).first();

  if (await rootCause.isVisible()) {
    await rootCause.fill(
      'Database connection pool exhausted due to increased concurrent requests.'
    );
  }

  await page.getByRole('textbox', {
    name: 'Resolution summary'
  }).fill(
    'Increased database connection pool capacity, restarted affected services and verified successful payment transactions.'
  );

  await page.getByRole('button', {
    name: 'Move to Resolved'
  }).click();

  await expect(
    page.getByRole('button', {
      name: 'Move to Closed'
    })
  ).toBeVisible();

  await pause(2500);

  await page.getByRole('button', {
    name: 'Move to Closed'
  }).click();

  await expect(
    page.getByRole('button', {
      name: 'Move to Closed'
    })
  ).toHaveCount(0);

  await pause(2500);

  // ==========================================
  // 13. ENGINEER MODULES
  // ==========================================

  console.log('Testing Engineer modules...');

  await navigate('My incidents');
  await navigate('Services');
  await navigate('Analytics');
  await navigate('Activity logs');
  await navigate('Notifications');
  await navigate('Settings');
  await navigate('Overview');

  // ==========================================
  // 14. GLOBAL SEARCH
  // ==========================================

  console.log('Testing global search...');

  await page.locator('body')
    .press('ControlOrMeta+k');

  const searchBox = page.getByRole('textbox', {
    name: 'Search incidents, services or'
  });

  await expect(searchBox).toBeVisible();

  await searchBox.fill('Payment');

  await pause(2500);

  await searchBox.fill('API Gateway');

  await pause(2000);

  await page.getByRole('button', {
    name: 'Close',
    exact: true
  }).click();

  await logout('N');

  // ==========================================
  // 15. VIEWER LOGIN
  // ==========================================

  console.log('Testing Viewer authentication...');

  await login('viewer@cloudops.test');

  await navigate('Overview');
  await navigate('Incidents');

  // ==========================================
  // 16. KANBAN BOARD
  // ==========================================

  console.log('Testing Kanban board...');

  await page.getByRole('button', {
    name: 'Kanban board'
  }).click();

  await pause(2500);

  // ==========================================
  // 17. VIEWER MODULES
  // ==========================================

  await navigate('Services');
  await navigate('Analytics');
  await navigate('Notifications');
  await navigate('Activity logs');
  await navigate('Settings');

  // ==========================================
  // 18. ROLE-BASED ACCESS VERIFICATION
  // ==========================================

  console.log('Testing Viewer permissions...');

  await page.goto(incidentHref);

  await expect(
    page.getByText(incidentTitle, { exact: true }).first()
  ).toBeVisible();

  await expect(
    page.getByRole('button', {
      name: 'Edit',
      exact: true
    })
  ).toHaveCount(0);

  await expect(
    page.getByRole('button', {
      name: 'Delete',
      exact: true
    })
  ).toHaveCount(0);

  await expect(
    page.getByRole('link', {
      name: 'Team',
      exact: true
    })
  ).toHaveCount(0);

  await pause(2000);

  await navigate('Overview');

  // ==========================================
  // 19. TABLET RESPONSIVENESS
  // ==========================================

  console.log('Testing tablet responsiveness...');

  await page.setViewportSize({
    width: 768,
    height: 1024
  });

  await pause(3000);

  expect(
    await page.evaluate(() =>
      document.documentElement.scrollWidth <=
      window.innerWidth
    )
  ).toBeTruthy();

  // ==========================================
  // 20. MOBILE RESPONSIVENESS
  // ==========================================

  console.log('Testing mobile responsiveness...');

  await page.setViewportSize({
    width: 390,
    height: 844
  });

  await pause(3000);

  expect(
    await page.evaluate(() =>
      document.documentElement.scrollWidth <=
      window.innerWidth
    )
  ).toBeTruthy();

  await page.evaluate(() => {
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'smooth'
    });
  });

  await pause(2500);

  await page.evaluate(() => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });

  await pause(2000);

  // ==========================================
  // 21. RESTORE DESKTOP VIEW
  // ==========================================

  await page.setViewportSize({
    width: 1920,
    height: 1080
  });

  await pause(2000);

  // ==========================================
  // 22. VIEWER LOGOUT
  // ==========================================

  await logout('J');

  // ==========================================
  // 23. FINAL LANDING PAGE
  // ==========================================

  await page.goto('http://localhost:5173/');

  await pause(3000);

  console.log('====================================');
  console.log('CloudOps demonstration completed.');
  console.log('Admin, Engineer and Viewer tested.');
  console.log('Incident lifecycle tested.');
  console.log('Responsive viewport checks completed.');
  console.log('====================================');

});
