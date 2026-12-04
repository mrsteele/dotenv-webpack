/* eslint-disable no-unused-vars */
/* eslint-disable no-undef */

// Basic
const TEST = process.env.TEST
const TEST2 = process.env.TEST2

// System
const PATH = process.env.PATH

// Expanded
const NODE_ENV = process.env.NODE_ENV
const BASIC = process.env.BASIC
const BASIC_EXPAND = process.env.BASIC_EXPAND
const MACHINE = process.env.MACHINE
const MACHINE_EXPAND = process.env.MACHINE_EXPAND
const UNDEFINED_EXPAND = process.env.UNDEFINED_EXPAND
const ESCAPED_EXPAND = process.env.ESCAPED_EXPAND
const MONGOLAB_DATABASE = process.env.MONGOLAB_DATABASE
const MONGOLAB_USER = process.env.MONGOLAB_USER
const MONGOLAB_PASSWORD = process.env.MONGOLAB_PASSWORD
const MONGOLAB_DOMAIN = process.env.MONGOLAB_DOMAIN
const MONGOLAB_PORT = process.env.MONGOLAB_PORT
const MONGOLAB_URI = process.env.MONGOLAB_URI
const MONGOLAB_USER_RECURSIVELY = process.env.MONGOLAB_USER_RECURSIVELY
const MONGOLAB_URI_RECURSIVELY = process.env.MONGOLAB_URI_RECURSIVELY
const WITHOUT_CURLY_BRACES_URI = process.env.WITHOUT_CURLY_BRACES_URI
const WITHOUT_CURLY_BRACES_USER_RECURSIVELY = process.env.WITHOUT_CURLY_BRACES_USER_RECURSIVELY
const WITHOUT_CURLY_BRACES_URI_RECURSIVELY = process.env.WITHOUT_CURLY_BRACES_URI_RECURSIVELY

// Alternative prefix
const TEST_ALT = META_ENV_TEST
const TEST2_ALT = META_ENV_TEST2

// Expand edge cases
const ESCAPED_MIDDLE = process.env.ESCAPED_MIDDLE
const SPECIAL_EXPAND = process.env.SPECIAL_EXPAND
const CIRCULAR_A = process.env.CIRCULAR_A
const CIRCULAR_B = process.env.CIRCULAR_B
const SELF = process.env.SELF
