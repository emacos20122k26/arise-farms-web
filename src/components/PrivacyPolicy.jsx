import LegalPageLayout from './LegalPageLayout';

function PrivacyPolicy() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      description="How Arise Farms and Estate Management collects, uses, shares and protects personal information."
    >
      <section>
        <h2>1. Introduction and business identity</h2>
        <p>
          This Privacy Policy explains how Arise Farms and Estate Management
          (&ldquo;Arise Farms&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or
          &ldquo;our&rdquo;) handles personal information when you use this website,
          contact us, create an account where available, place an order or subscribe
          to our newsletter. This policy is intended to support compliance with the
          Nigeria Data Protection Act 2023 (NDPA) and other applicable Nigerian law.
        </p>
        <p>
          We are an agricultural and property-management platform based in Nigeria.
          The website is hosted on Vercel and may use separate database, email and
          payment-service providers.
        </p>
      </section>

      <section>
        <h2>2. Personal information we collect</h2>
        <p>We collect only information that is submitted to us or generated through use of the website. Depending on how you interact with us, this may include:</p>
        <ul>
          <li>Account information: name, email address and a securely hashed password when account registration is used.</li>
          <li>Contact information: name, email address, optional phone number, subject and message.</li>
          <li>Order information: name, email address, phone number, delivery address, delivery instructions, selected products, quantities and order reference.</li>
          <li>Newsletter information: email address and subscription or unsubscribe status.</li>
          <li>Payment information: Pi Network user identifier, payment identifier, transaction identifier, payment amount, currency, status, order metadata and provider response data.</li>
          <li>Technical information: browser or device information, request timestamps and similar connection or security information that hosting or infrastructure providers may process.</li>
        </ul>
        <p>
          We do not ask you to provide a Pi wallet password, private key or wallet
          passphrase. A Pi access token is sent to our server for authentication and
          verification, but it is used for that purpose and is not stored in the
          application&apos;s payment records.
        </p>
      </section>

      <section>
        <h2>3. Account and registration information</h2>
        <p>
          The platform contains account authentication functionality for customers
          and administrators. When you register or sign in, we process your name,
          email address, password and account role. Passwords are stored as hashes,
          not in plain text. Account sessions are maintained with an HTTP-only
          authentication cookie for a limited session period.
        </p>
        <p>
          Account registration is not required to browse the catalog or create an
          order. The website may not currently expose a customer registration screen,
          even though the backend supports account authentication.
        </p>
      </section>

      <section>
        <h2>4. Contact and communication information</h2>
        <p>
          When you submit the contact form, we store your name, email address,
          optional phone number, subject and message so that we can respond, keep a
          record of the request and administer customer support. Contact messages
          are stored in the database; automatic routing to an inbox is not currently
          configured.
        </p>
        <p>
          When you subscribe to the newsletter, we store your email address and
          confirmation or unsubscribe status. Confirmation and unsubscribe links
          are time-limited, and the application stores hashes of those links rather
          than the raw tokens. Newsletter email delivery depends on a configured
          email provider.
        </p>
      </section>

      <section>
        <h2>5. Orders, transactions and fulfilment</h2>
        <p>
          When you place an order, we process the details needed to calculate the
          order, reserve stock, verify payment and manage fulfilment. This includes
          your contact and delivery details, order contents, totals, payment status
          and delivery status. The platform can record order and payment information
          in PostgreSQL and can display that information to authorised administrators.
        </p>
        <p>
          The system does not currently provide a customer-facing order-history
          page. Delivery partners are engaged only where a delivery is arranged and
          only the information necessary for that delivery is shared.
        </p>
      </section>

      <section>
        <h2>6. Technical information, IP addresses and server logs</h2>
        <p>
          Our hosting and infrastructure providers may process IP addresses,
          browser and device information, request timestamps, referring pages,
          error information and security events to deliver the website, prevent
          abuse and maintain reliability. This application does not currently use
          an application-level analytics or advertising tracker.
        </p>
        <p>
          Server-side request logs and their retention periods are controlled by the
          hosting, database and other infrastructure providers we use. We will
          review those configurations as our operational practices develop.
        </p>
      </section>

      <section>
        <h2>7. Cookies, local storage and similar technologies</h2>
        <p>We use the following technologies:</p>
        <ul>
          <li><strong>CSRF cookie:</strong> a non-HTTP-only cookie used together with a request header to help protect form submissions from cross-site request forgery.</li>
          <li><strong>Session cookie:</strong> an HTTP-only authentication cookie used when an account session is created. It expires after a limited period and is cleared when you log out.</li>
          <li><strong>Browser local storage:</strong> the shopping cart is stored in your browser under <code>ariseFarmsCart-v2</code> so it can remain available after a page refresh.</li>
        </ul>
        <p>
          These technologies are primarily necessary for security and website
          functionality. We do not currently use advertising cookies or third-party
          analytics cookies. You can clear local storage and cookies through your
          browser settings, but doing so may remove your saved cart or sign you out.
        </p>
      </section>

      <section>
        <h2>8. How we use personal information</h2>
        <p>We use personal information to:</p>
        <ul>
          <li>operate and secure the website and account sessions;</li>
          <li>process, verify and administer orders and payments;</li>
          <li>provide customer support and respond to enquiries;</li>
          <li>arrange fulfilment and communicate about an order where necessary;</li>
          <li>send requested newsletter communications and handle subscriptions or opt-outs;</li>
          <li>prevent fraud, abuse and unauthorised access;</li>
          <li>maintain records, resolve disputes and meet legal or regulatory obligations; and</li>
          <li>improve the reliability and functionality of the platform.</li>
        </ul>
      </section>

      <section>
        <h2>9. Legal basis for processing</h2>
        <p>We process personal information where one or more of the following applies:</p>
        <ul>
          <li><strong>Contract:</strong> to provide services or take steps requested before entering into a purchase or service contract.</li>
          <li><strong>Consent:</strong> for optional communications such as newsletter subscription. You may withdraw consent by unsubscribing.</li>
          <li><strong>Legal obligation:</strong> where processing is required by applicable Nigerian law or a lawful authority.</li>
          <li><strong>Legitimate interests:</strong> to secure the platform, prevent fraud, administer operations and respond to enquiries, where those interests are not overridden by your rights.</li>
        </ul>
      </section>

      <section>
        <h2>10. Sharing and disclosures</h2>
        <p>
          We may share personal information with service providers and other parties
          only where reasonably necessary for the purposes described in this policy.
          This may include:
        </p>
        <ul>
          <li>Vercel or another hosting provider for website deployment and delivery;</li>
          <li>a PostgreSQL database provider for application data storage;</li>
          <li>Pi Network and its relevant platform services for authentication and payment processing;</li>
          <li>Resend or another configured email provider for newsletter messages;</li>
          <li>delivery or logistics partners where an order requires fulfilment; and</li>
          <li>professional advisers, regulators or law-enforcement authorities where required by law or to protect rights and safety.</li>
        </ul>
        <p>
          We do not sell personal information. Providers are expected to use data
          only for the services they perform for us, subject to their own terms and
          privacy notices. Their processing may be subject to their applicable
          locations and legal frameworks.
        </p>
      </section>

      <section>
        <h2>11. Pi Network payment information and verification</h2>
        <p>
          Pi checkout uses the Pi Browser SDK. We receive or process the Pi user
          identifier, access token for authentication, payment identifier,
          transaction identifier, amount, currency, status and order metadata. The
          server verifies the authenticated Pi account, payment amount, payer,
          order reference and transaction before marking an order paid.
        </p>
        <p>
          Pi Network may process information under its own terms and privacy policy.
          We do not control its processing. We do not request or store wallet
          passwords, private keys or passphrases.
        </p>
      </section>

      <section>
        <h2>12. Data security</h2>
        <p>
          We use reasonable administrative and technical measures appropriate to the
          information involved, including password hashing, HTTP-only session
          cookies, CSRF checks, input validation, server-side payment verification,
          access controls and database-backed storage. HTTPS and provider-level
          security depend on the hosting and service configurations in use.
        </p>
        <p>
          No system can guarantee absolute security. If you believe information has
          been compromised, contact us promptly using the details below.
        </p>
      </section>

      <section>
        <h2>13. Data retention and deletion</h2>
        <p>
          We retain personal information only for as long as reasonably necessary for
          the purpose collected, to administer orders and accounts, to resolve
          disputes, to enforce agreements and to meet legal or regulatory
          requirements. Retention periods are assessed by data category:
        </p>
        <ul>
          <li>Account records are retained while an account remains active and for a reasonable period after closure where needed.</li>
          <li>Order and payment records are retained for operational, dispute, fraud-prevention and legal-record purposes.</li>
          <li>Contact messages are retained while a request is open and for a reasonable follow-up period.</li>
          <li>Newsletter data is retained until you unsubscribe or your request is otherwise completed.</li>
          <li>Confirmation and unsubscribe tokens expire after 24 hours, and their stored hashes are cleared after use or expiry where the application updates them.</li>
          <li>Cart data remains in local storage until you remove it, clear it, or clear your browser storage.</li>
        </ul>
        <p>
          The business has not yet adopted a single published retention schedule.
          It should document and review retention periods before production use,
          especially for payment, order and server-log records.
        </p>
      </section>

      <section>
        <h2>14. Your rights under the NDPA</h2>
        <p>Subject to applicable exceptions, you may request to:</p>
        <ul>
          <li>access personal information we hold about you;</li>
          <li>correct inaccurate or incomplete information;</li>
          <li>delete information where it is no longer necessary or you withdraw consent;</li>
          <li>restrict or object to certain processing;</li>
          <li>receive a portable copy of information you provided where the request applies;</li>
          <li>withdraw consent where processing is based on consent; and</li>
          <li>complain to us or to the relevant Nigerian data-protection authority.</li>
        </ul>
        <p>
          We may need to verify your identity and may refuse or limit a request where
          an exception applies, including where information must be retained for law,
          security, fraud prevention or another person&apos;s rights.
        </p>
      </section>

      <section>
        <h2>15. Children&apos;s privacy</h2>
        <p>
          This website is not directed to children and we do not knowingly collect
          personal information from a child without appropriate consent or
          involvement from a parent or guardian. If you believe a child has provided
          personal information without the required authority, contact us so we can
          review and delete it where appropriate.
        </p>
      </section>

      <section>
        <h2>16. Third-party websites and services</h2>
        <p>
          Our website may link to or integrate third-party services, including Pi
          Network and the email or hosting providers used for operations. Those
          services operate under their own terms and privacy notices. We are not
          responsible for their independent practices, and you should review their
          policies before providing information to them.
        </p>
      </section>

      <section>
        <h2>17. Changes to this Privacy Policy</h2>
        <p>
          We may update this policy to reflect changes to our website, services,
          providers or legal obligations. We will revise the &ldquo;Last updated&rdquo;
          date and, where a change is material, may provide a more prominent notice.
          The current version is the one published on this website.
        </p>
      </section>

      <section>
        <h2>18. Contact and complaints</h2>
        <p>
          To ask a privacy question, request access or correction, object to
          processing, withdraw consent or request deletion, contact:
        </p>
        <address className="legal-contact-block">
          <strong>Arise Farms and Estate Management</strong><br />
          Email: [PASTE OFFICIAL EMAIL]<br />
          Phone: [PASTE BUSINESS PHONE]<br />
          Address: [PASTE BUSINESS ADDRESS]<br />
          Website: [PASTE LIVE VERCEL URL]
        </address>
        <p>
          Please describe your request and the information involved. We may ask for
          reasonable information to verify your identity. If you are not satisfied
          with our response, you may lodge a complaint with the Nigeria Data
          Protection Commission (NDPC) or another competent Nigerian authority.
        </p>
      </section>

      <aside className="legal-notice">
        <strong>Legal draft:</strong> This policy is a draft for review against the
        business&apos;s actual processing activities and should be reviewed by a
        qualified Nigerian legal or data-protection adviser before final publication.
      </aside>
    </LegalPageLayout>
  );
}

export default PrivacyPolicy;
