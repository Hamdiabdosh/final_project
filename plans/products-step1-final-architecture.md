# Products Module Final Architecture - Step 1

## Goal

Redesign the product-adding system so it looks professional, matches real business workflows, and can be defended clearly during project review.

This step defines the final architecture before implementation.

Important design decision:
- Keep the current product cards design on the Products page
- Redesign the add/edit product experience and business logic behind it

---

## Core Model

The system will use 3 layers:

### 1. Parent Product
This is the master catalog item.

Examples:
- Steel Rod
- Paint
- Ceramic Tile

Parent product stores shared information:
- Product name
- Category
- Supplier
- Brand
- Unit type
- Description
- Main image
- Sales type
- Status
- Barcode option enabled/disabled
- Audit fields

### 2. Attributes
These define how a product can vary.

Examples:
- Thickness
- Color
- Length
- Size
- Material
- Brand

Attributes are reusable system definitions, not one-off text fields.

### 3. Variants
These are the real sellable versions of the product.

Examples:
- Steel Rod | 10mm | Red | 6m
- Steel Rod | 12mm | Blue | 6m
- Steel Rod | 12mm | Blue | 9m

Each variant can have:
- SKU
- Barcode
- Cost price
- Retail price
- Wholesale price
- Variant image
- Variant description
- Expiry date if needed
- Active/inactive status

Stock will not be entered during product creation.

---

## Final Workflow

The add-product process will become a multi-step wizard.

### Step 1. Basic Product Info
Fields:
- Product name
- Category
- Supplier
- Brand
- Unit type
- Description
- Main image
- Sales type: retail, wholesale, both
- Status: draft, active
- Barcode mode: optional for this product

Rules:
- No stock quantity is entered here
- Parent product can be saved even before physical stock arrives
- Product name must be unique enough to avoid obvious duplicates

### Step 2. Product Type
Choices:
- Simple product
- Product with variants

Rules:
- Simple product has one sellable item under the parent
- Variant product has multiple sellable combinations

### Step 3. Attribute Setup
User selects only the attributes needed for that product.

Examples:
- Steel Rod: Thickness, Color, Length
- Paint: Color, Volume, Brand
- Chair: Color, Material

Rules:
- One product can have many attributes
- Attributes come from the system list
- Custom values can still be added where needed

### Step 4. Attribute Values
User adds values for the selected attributes.

Examples:
- Thickness: 10mm, 12mm
- Color: Red, Blue
- Length: 6m, 9m

Rules:
- Values are grouped under each attribute
- Empty attributes cannot continue
- Duplicate values under the same attribute are blocked

### Step 5. Variant Generation
System generates combinations automatically.

Chosen rule for this project:
- Generate combinations automatically
- Let staff keep only the combinations they actually need

Why:
- Looks smart and professional
- Avoids manual repetitive entry
- Still reflects real business where not every theoretical combination exists

Example:
- Generated:
  - 10mm | Red | 6m
  - 10mm | Red | 9m
  - 10mm | Blue | 6m
  - 12mm | Blue | 9m
- Staff removes combinations the business does not sell

### Step 6. Variant Details
Each remaining combination gets editable business details.

Fields per variant:
- SKU
- Barcode if barcode mode is enabled
- Cost price
- Retail price
- Wholesale price
- Low stock threshold
- Variant image
- Variant description
- Expiry date if applicable
- Active/inactive toggle

Rules:
- SKU is auto-generated
- SKU can be edited manually
- SKU must remain unique
- Barcode is optional
- Prices can differ between variants

### Step 7. Review and Save
Show a final summary before save.

Summary should include:
- Parent product info
- Product type
- Selected attributes
- Variant count
- Missing required fields
- Duplicate warnings
- SKU preview
- Status to save with

Save actions:
- Save as Draft
- Publish as Active

Archive will be available later as a product lifecycle action, not at first creation.

---

## Product Status Model

The system will use these statuses:

### Draft
Meaning:
- Product exists in catalog setup
- Not yet ready for normal sales/inventory operations

Used when:
- Details are incomplete
- Variants are still being prepared
- Waiting for supervisor check later

### Active
Meaning:
- Product is approved for normal use
- Can be searched, received, sold, and reported

### Archived
Meaning:
- Product is no longer in active use
- Historical records remain intact
- Should not appear in normal active product lists

Important rule:
- Replace hard delete with archive for products that already have business history

---

## Stock Design

### Key Decision
Product creation and stock receiving will be separate.

This is a major professional improvement.

### Why They Are Separate
Creating a product means:
- "This item exists in our catalog"

Receiving stock means:
- "Physical units of this item arrived at a branch/store"

These are different business events and should not be mixed.

### What Happens During Product Creation
- Parent product is created
- Attributes are linked
- Variants are created
- SKU is generated
- Product status is saved
- Stock remains zero

### What Happens During Stock Receiving
User goes to Receive Stock and records:
- Supplier
- Branch
- Product or variant
- Quantity received
- Unit cost
- Expiry date if needed
- Notes/reference
- Receipt details

Then the system:
- Increases stock for the correct product or variant
- Records movement history
- Stores who received it
- Stores when it was received

### Scenario
1. Inventory staff creates `Steel Rod`
2. Adds attributes:
   - Thickness
   - Color
   - Length
3. Generates needed variants
4. Saves product as `Active`
5. Stock is still `0`
6. Later, goods arrive from supplier
7. Staff opens Receive Stock
8. Selects:
   - Variant: `Steel Rod | 10mm | Red | 6m`
   - Branch: Main Branch
   - Quantity: 50
9. System updates inventory and audit trail

This is the correct professional flow.

---

## SKU and Barcode Rules

### SKU
Decision:
- Auto-generate SKU
- Allow manual edit

Recommended format:
- Based on product name plus variant values
- Example: `STEELROD-10MM-RED-6M`

Rules:
- SKU must be unique
- If generated SKU already exists, add suffix
- User can edit SKU before save
- Edited SKU must still pass uniqueness check

### Barcode
Decision:
- Barcode is optional
- User chooses whether it is needed

Rules:
- Product can exist without barcode
- Variant can have barcode if business wants it
- If barcode is used, uniqueness should be enforced

---

## Variant Rules

These are the rules that make the system look serious.

### Rule 1. No duplicate variant combinations
The same parent product cannot have the same exact attribute combination twice.

Blocked example:
- Steel Rod | 10mm | Red | 6m
- Steel Rod | 10mm | Red | 6m

### Rule 2. Variant pricing can differ
Each variant can have different:
- Cost price
- Retail price
- Wholesale price

### Rule 3. Not all combinations are required
System generates combinations, but user can remove unnecessary ones.

### Rule 4. Simple products are still supported
If a product does not need attributes, it can be saved as a simple product.

### Rule 5. Variant activity can be controlled
A variant can be inactive without deleting the parent product.

---

## Validation Rules

The new add-product system should validate more than basic text entry.

### Parent product validation
- Product name is required
- Product name must be at least 2 characters
- Category should be selected
- Sales type must be valid
- Status must be valid

### Variant validation
- At least one variant is required for variant products
- Each variant must have a unique combination
- Each variant must have a SKU
- Variant prices must be numbers
- Low threshold cannot be negative

### Business validation
- Retail price should not be below cost price unless intentionally allowed
- Wholesale price should not be below cost price unless intentionally allowed
- Expiry date should not be invalid
- Duplicate barcode should be blocked if barcode is used

### UX validation
- Show field-level error messages
- Show warnings before final save
- Show duplicate warnings early, not only after submit

---

## Audit and Review Logic

To look more professional, the module should support strong tracking.

Required audit fields:
- created_by
- created_at
- updated_by
- updated_at

Recommended next audit fields:
- status_changed_by
- status_changed_at
- archived_by
- archived_at

What teachers may ask:
- Who created this product?
- Who changed the price?
- Who archived it?

This architecture supports those answers.

---

## Products Page UI Direction

Important instruction from user:
- Keep the current product cards design

So the redesign will be:
- Keep the existing cards concept
- Improve the add/edit experience behind the scenes
- Upgrade the page header, filters, and actions around the cards

### Products listing page
Keep:
- Product cards look and general style

Improve:
- Status filters: All, Draft, Active, Archived
- Better quick actions: Edit, View, Archive, Receive Stock
- Show variant count
- Show status badge
- Show stock state more clearly

### Add/Edit product UI
Change from:
- One long crowded modal

Change to:
- Large multi-step wizard modal or drawer

Recommended sections:
- Step progress header
- Main form area
- Sticky review summary on desktop
- Clear action buttons

This gives a premium business-app feel while preserving the cards the user already likes.

---

## Questions the System Must Be Able to Answer

These questions should be naturally supported by the new design.

1. Can one product have many attributes?
Yes.

2. Can one product exist without variants?
Yes.

3. Can the system prevent duplicate variants?
Yes.

4. Can prices differ between variants?
Yes.

5. Can stock be tracked after creation instead of during creation?
Yes.

6. Can users save incomplete products?
Yes, using Draft.

7. Can products be retired without losing history?
Yes, using Archive.

8. Can SKU be generated automatically?
Yes, with manual edit allowed.

9. Is barcode mandatory?
No, it is optional.

10. Can only selected combinations be saved?
Yes.

---

## Supervisor Review Notes

If reviewing this module as a supervisor, the expected strengths are:
- Clear separation between catalog and inventory movement
- Real-world parent/attribute/variant model
- Draft and archive lifecycle
- Better validation
- Reduced duplication
- Better auditability

Main questions a teacher may ask:
- Why not save stock during creation?
- Why not create every variation as a separate product?
- Why allow draft?
- Why allow only selected combinations?
- How are duplicates prevented?

This architecture provides strong answers for all of them.

---

## Implementation Order After Step 1

### Step 2
Update backend and database rules:
- product status
- archive behavior
- SKU logic
- barcode logic
- variant uniqueness logic

### Step 3
Redesign the add/edit product UI into the new multi-step flow

### Step 4
Update products page actions and filters while keeping the current cards design

### Step 5
Connect the final product flow cleanly with Receive Stock

---

## Final Agreed Decisions

- Keep the current product cards design
- Use parent product + attributes + variants model
- Generate variant combinations automatically
- Let staff keep only needed combinations
- Keep stock receiving separate from product creation
- Auto-generate SKU and allow manual edit
- Barcode is optional
- Use Draft, Active, Archived statuses
- Replace hard delete with archive for products with history
- Add stronger validation and audit support
