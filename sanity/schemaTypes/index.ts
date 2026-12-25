import { berandaType } from "./beranda";
import { categoryType } from "./category";
import { productType } from "./product";
import { userType } from "./user";
import { sizeProfileType } from "./size";
import { orderType, orderItemType, orderMeasurementType } from "./order";
import { paymentType, statusHistoryType, revisionType } from "./payment";
import { materialType, materialRequirementType, stockMutationType, handoverType } from "./inventory";
import { invoiceType, paymentAllocationType, orderCounterType, expenseType } from "./finance";
import { authTokenType, notificationType } from "./auth";

import { pengaturanType } from "./pengaturan";
import { pengembalianType } from "./pengembalian";
import { wishesType } from "./wishes";

export const schemaTypes = [
  berandaType,
  categoryType,
  productType,
  userType,
  sizeProfileType,
  orderType,
  orderItemType,
  orderMeasurementType,
  paymentType,
  statusHistoryType,
  revisionType,
  materialType,
  materialRequirementType,
  stockMutationType,
  handoverType,
  invoiceType,
  paymentAllocationType,
  orderCounterType,
  expenseType,
  pengaturanType,
  pengembalianType,
  wishesType,
  authTokenType,
  notificationType,
];
